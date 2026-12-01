"""Adapt one durable graph invocation to the workspace's existing SSE run protocol."""

import asyncio

from openai import AuthenticationError, PermissionDeniedError
from services.core.deep.model.output import InvalidAnswer
from services.core.deep.settings import MissingModelKey
from services.core.engine.locales.copy import Copy
from services.core.engine.worker import ConversationWorker
from services.core.store.database import new_id
from services.core.store.runs.checkpoints import Superseded
from services.core.store.runs.lifecycle import event


class DeepRuntime(ConversationWorker):
    def __init__(self, store, graph):
        super().__init__(store, graph, step=0)
        self.graph = graph

    def schedule(self, run_id, user):
        with self.store.read() as db:
            row = db.execute("SELECT status,version FROM runs WHERE id=?", (run_id,)).fetchone()
        for (task_run, version), task in tuple(self.tasks.items()):
            if task_run == run_id and (
                not row or row["status"] != "running" or row["version"] != version
            ):
                task.cancel()
        super().schedule(run_id, user)

    async def execute(self, run, user):
        previous = [
            task
            for (rid, version), task in self.tasks.items()
            if rid == run["id"] and version < run["version"]
        ]
        if previous:
            await asyncio.gather(*previous, return_exceptions=True)
        await super().execute(run, user)

    async def progress(self, run, text):
        with self.store.write() as db:
            self.checkpoints.check(db, run)
            if text:
                event(db, run["id"], "progress", {"text": text})

    def inputs(self, run):
        with self.store.read() as db:
            rows = db.execute(
                """SELECT m.role,m.content FROM messages m JOIN runs r ON m.run_id=r.id
                   WHERE r.owner=? AND r.thread_id=? AND (m.role!='assistant' OR m.content!='')
                ORDER BY m.rowid""",
                (run["owner"], run["thread_id"]),
            )
            return [dict(row) for row in rows]

    async def prepare(self, run, user, state):
        if not state.get("graph_key"):
            if state.get("stage"):
                self.checkpoints.fail(run, Copy(run["locale"])("legacy_engine"))
                raise Superseded()
            state = {"engine": "deep", "graph_key": new_id()}
            self.checkpoints.save(run, state)
        try:
            result = await self.graph.run(
                state["graph_key"],
                self.inputs(run),
                state.get("resume"),
                user.token,
                run["locale"],
                lambda text: self.progress(run, text),
            )
        except InvalidAnswer:
            # The graph has finished. A fresh user turn may now start safely.
            self.checkpoints.save(run, {**state, "stage": "invalid_answer"})
            raise
        if "interrupt" in result:
            pending = {
                **result["interrupt"],
                "revision": 1,
                "requested_by": {"name": user.name, "upn": user.upn},
            }
            return {
                "engine": "deep",
                "graph_key": state["graph_key"],
                "stage": "review",
                "interrupt": pending,
            }
        return {**state, "stage": "reported", "result": result["result"]}

    def failure_message(self, run, exc):
        copy = Copy(run["locale"])
        if isinstance(exc, MissingModelKey):
            return copy("model_key_missing")
        if isinstance(exc, (AuthenticationError, PermissionDeniedError)):
            return copy("model_access_denied")
        if isinstance(exc, InvalidAnswer):
            return copy("model_invalid_answer")
        return super().failure_message(run, exc)
