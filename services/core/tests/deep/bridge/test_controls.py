import asyncio

from services.core.api.contracts import Completion, Control
from services.core.deep.runtime.adapter import DeepRuntime
from services.core.store.commands.controls import control
from services.core.store.database import Database, new_id
from services.core.store.runs.lifecycle import start
from services.core.store.threads.snapshot import Threads
from services.shared.auth import Principal


class PausableGraph:
    def __init__(self):
        self.started = asyncio.Queue()
        self.release = asyncio.Event()

    async def run(self, key, messages, resume, token, locale, progress):
        await self.started.put((key, messages[-1]["content"]))
        await self.release.wait()
        await progress("Done")
        return {"result": {"sections": [], "unresolved": []}}

    async def close(self):
        pass


async def test_stop_continue_reuses_graph_but_steer_uses_fresh_input(tmp_path):
    store = Database(tmp_path / "core.db")
    graph = PausableGraph()
    runtime = DeepRuntime(store, graph)
    user = Principal("a", "a", "a", "token", frozenset())
    with store.write() as db:
        rid = start(
            db,
            "a",
            Completion(
                model="bookstore",
                stream=True,
                thread_id="t",
                messages=[{"role": "user", "content": "initial"}],
            ),
        )

    def change(action, **more):
        with store.write() as db:
            control(db, "a", "t", Control(run_id=rid, request_id=new_id(), action=action, **more))
        runtime.schedule(rid, user)

    runtime.schedule(rid, user)
    initial, _ = await asyncio.wait_for(graph.started.get(), 1)
    change("stop")
    change("continue")
    assert await asyncio.wait_for(graph.started.get(), 1) == (initial, "initial")
    change("steer", text="new direction")
    key, prompt = await asyncio.wait_for(graph.started.get(), 1)
    assert key != initial and prompt == "new direction"
    graph.release.set()
    await asyncio.gather(*runtime.tasks.values(), return_exceptions=True)
    with store.read() as db:
        saved = Threads.snapshot(db, "a", "t")
        assert saved["run"]["status"] == "completed"
        assert len([m for m in saved["messages"] if m["role"] == "assistant"]) == 1
    await runtime.close()
