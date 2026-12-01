import asyncio
import sqlite3

from services.core.store.database import Database
from services.core.tests.conftest import events
from services.core.tests.decisions.test_approval import decision, pending


def test_existing_events_gain_nullable_versions_without_rewriting_their_history(tmp_path):
    path = tmp_path / "old.db"
    with sqlite3.connect(path) as db:
        db.execute("""CREATE TABLE events(cursor INTEGER PRIMARY KEY AUTOINCREMENT,run_id TEXT NOT NULL,
                        kind TEXT NOT NULL,payload TEXT NOT NULL)""")
        db.execute("INSERT INTO events(run_id,kind,payload) VALUES('legacy','started','{}')")
    store = Database(path)
    store.initialize()
    with store.read() as db:
        row = db.execute("SELECT cursor,run_version FROM events WHERE run_id='legacy'").fetchone()
        assert tuple(row) == (1, None)


async def test_lost_approval_response_survives_recovery_and_replay(session):
    run, proposal = await pending(session)
    entered = asyncio.Event()
    block = asyncio.Event()
    call = session.gateway.call

    async def committed(name, args, token):
        result = await call(name, args, token)
        if name == "reserve_book":
            entered.set()
            await block.wait()
        return result

    session.gateway.call = committed
    body = {
        **decision(proposal, "approve"),
        "request_id": "crash-replay",
        "expected_run_version": run["version"],
    }
    (await session.control("resume", run, **body)).raise_for_status()
    await asyncio.wait_for(entered.wait(), 1)
    await session.runtime.close()
    session.runtime.recover()
    block.set()
    replay = await session.control("resume", run, **body)
    replay.raise_for_status()
    stopped = replay.json()["run"]
    assert stopped["status"] == "stopped" and len(session.gateway.receipts) == 1
    (
        await session.control("continue", stopped, expected_run_version=stopped["version"])
    ).raise_for_status()
    result = await session.until("completed")
    assert len(session.gateway.receipts) == 1
    assert sum(m["decision"] == "approved" for m in result["messages"]) == 1
    chunks = events(
        await session.http.get("/v1/threads/thread/events", params={"run_id": run["id"]})
    )
    versions = [chunk["x_tact"]["run_version"] for chunk in chunks]
    assert versions == sorted(versions)
    assert versions[-1] == result["run"]["version"]
