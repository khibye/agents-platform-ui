import asyncio

from services.core.store.database import Database
from services.core.store.threads.snapshot import Threads


async def test_paused_queue_survives_completion_and_reload_then_resumes_in_order(session):
    session.runtime.step = 0.04
    running = asyncio.create_task(session.send())
    original = (await session.until("running"))["run"]
    first = (await session.queue("add", text="Check Piranesi at North")).json()["queue"][0]
    second = (await session.queue("add", text="Check Piranesi at West")).json()["queue"][1]

    paused = await session.queue("pause")
    paused.raise_for_status()
    assert paused.json()["run"]["id"] == original["id"]
    await running
    final = await session.snapshot()
    assert final["run"]["status"] == "completed"
    assert final["queue_paused"]
    assert final["queue"] == [first, second]

    reopened = Database(session.runtime.store.path)
    with reopened.read() as db:
        assert Threads.snapshot(db, "alice", "thread")["queue_paused"]
    summary = (await session.http.get("/v1/threads?view=summary")).json()["threads"][0]
    assert summary["queue_paused"]

    # Editing, removing and reordering a held queue must not implicitly release it.
    (await session.queue("move", id=second["id"], index=0)).raise_for_status()
    stale = await session.queue("resume", revision=final["queue_revision"])
    assert stale.status_code == 409
    current = await session.snapshot()
    assert current["queue_paused"] and current["run"]["id"] == original["id"]
    resume = {"action": "resume", "revision": current["queue_revision"], "request_id": "release"}
    for _ in range(2):
        response = await session.http.post("/v1/threads/thread/queue", json=resume)
        response.raise_for_status()
        assert not response.json()["queue_paused"]
    final = await session.until("completed")
    assert not final["queue"]
    assert [m["content"] for m in final["messages"] if m["role"] == "user"] == [
        "Check Piranesi at Central", second["text"], first["text"],
    ]


async def test_pause_persists_across_empty_queue_and_manual_new_message(session):
    await session.send()
    (await session.queue("pause")).raise_for_status()
    (await session.queue("add", text="Later")).raise_for_status()
    before = await session.snapshot()
    (await session.queue("remove", id=before["queue"][0]["id"])).raise_for_status()
    await session.send("Check Piranesi at West")
    current = await session.snapshot()
    assert current["queue_paused"] and not current["queue"]
    (await session.queue("add", text="Later again")).raise_for_status()
    current = await session.snapshot()
    assert current["queue_paused"] and current["queue"][0]["text"] == "Later again"
