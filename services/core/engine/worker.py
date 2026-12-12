import asyncio
import json
import logging
import os
import re

from services.core.engine.bookstore.gateway import ToolFailure
from services.core.engine.connections.mcp import ConnectedMcp
from services.core.engine.locales.copy import Copy
from services.core.store.commands.queue.delivery import drain
from services.core.store.editing.safety import execution_scope
from services.core.store.runs.checkpoints import Checkpoints, Superseded
from services.core.store.runs.lifecycle import add_message, event


class ConversationWorker:
    def __init__(self, store, resources, step=None, chunk=None):
        self.store = store
        self.resources = resources
        self.connections = ConnectedMcp()
        self.checkpoints = Checkpoints(store)
        self.step = float(os.getenv("TACT_STEP_SECONDS", ".75")) if step is None else step
        self.chunk = float(os.getenv("TACT_CHUNK_SECONDS", ".055")) if chunk is None else chunk
        self.tasks = {}

    def recover(self):
        with self.store.write() as db:
            for row in db.execute("SELECT id FROM runs WHERE status='running'").fetchall():
                db.execute(
                    "UPDATE runs SET status='stopped', version=version+1 WHERE id=?", (row["id"],)
                )
                event(db, row["id"], "stopped", {"reason": "restart"})

    async def close(self):
        tasks = tuple(self.tasks.values())
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        await self.resources.close()

    def schedule(self, run_id, user):
        if not run_id:
            return
        with self.store.read() as db:
            run = db.execute(
                """SELECT runs.*, threads.agent FROM runs JOIN threads
                   ON threads.owner=runs.owner AND threads.id=runs.thread_id
                   WHERE runs.id=? AND runs.status='running'""", (run_id,),
            ).fetchone()
        if not run:
            return
        key = (run_id, run["version"])
        if key not in self.tasks:
            task = asyncio.create_task(self.execute(run, user))
            self.tasks[key] = task
            task.add_done_callback(lambda _: self.tasks.pop(key, None))

    async def progress(self, run, text):
        with self.store.write() as db:
            self.checkpoints.check(db, run)
            event(db, run["id"], "progress", {"text": text})
        await asyncio.sleep(self.step)
        with self.store.read() as db:
            self.checkpoints.check(db, run)

    async def execute(self, run, user):
        scope = execution_scope.set((self.store, run))
        try:
            state = json.loads(run["state"])
            if "result" not in state:
                state = await (
                    self.prepare(run, user, state) if run["agent"] == "bookstore"
                    else self.connections.prepare(run, user.token, self.progress)
                )
                self.checkpoints.save(run, state)
            await self.deliver(run, state, user)
        except Superseded:
            return
        except Exception as exc:  # noqa: BLE001 -- a failed worker must persist its terminal status
            if not isinstance(exc, ToolFailure):
                logging.getLogger(__name__).error(
                    "Mock run %s failed (%s)", run["id"], type(exc).__name__
                )
            self.checkpoints.fail(run, self.failure_message(run, exc))
        finally:
            execution_scope.reset(scope)

    def failure_message(self, run, exc):
        return Copy(run["locale"])("source_error" if isinstance(exc, ToolFailure) else "run_error")

    async def deliver(self, run, state, user):
        result = state["result"]
        text = "\n\n".join(s["content"] for s in result["sections"])
        for part in re.findall(r"\S+\s*|\s+", text[len(run["partial"]) :]):
            with self.store.write() as db:
                self.checkpoints.check(db, run)
                db.execute("UPDATE runs SET partial=partial||? WHERE id=?", (part, run["id"]))
                event(db, run["id"], "delta", {"text": part})
            await asyncio.sleep(self.chunk)
        with self.store.write() as db:
            self.checkpoints.check(db, run)
            sent_at = add_message(db, run, "assistant", text, result, state.get("decision"))
            db.execute("UPDATE runs SET status='completed',partial='' WHERE id=?", (run["id"],))
            event(db, run["id"], "final", {**result, "sent_at": sent_at})
            new_run = drain(db, run["owner"], run["thread_id"])
        self.schedule(new_run, user)
