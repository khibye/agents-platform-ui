import json
from uuid import UUID

import pytest
from services.core.deep.storage.database import DeepDatabase
from services.core.store.database import dump
from services.core.store.runs.lifecycle import add_message, begin
from services.core.store.threads.index import summaries
from services.core.store.threads.snapshot import Threads

CREATED = 1_760_000_000_000
CHECKPOINT = CREATED + 1_250
REPLIED = CREATED + 10_000


def checkpoint_id(when):
    ticks = when * 10_000 + 0x01B21DD213814000
    return str(UUID(int=((ticks >> 12) << 80) | (0x6 << 76) |
                    ((ticks & 0xFFF) << 64) | (0b10 << 62)))


def seed(store, *, condition="recovered"):
    with store.write() as db:
        db.execute(
            """INSERT INTO threads(owner,id,title,agent,created_at,last_message_at)
               VALUES('alice','chat','Read catalog','bookstore',?,?)""", (CREATED, CREATED)
        )
        run = begin(db, "alice", "chat", "Read catalog", "en")
        if condition == "steered":
            add_message(db, {"id": run, "owner": "alice", "thread_id": "chat"}, "user", "Read all")
        add_message(db, {"id": run, "owner": "alice", "thread_id": "chat"}, "assistant", "Ready")
        db.execute("UPDATE runs SET state=?,status='completed' WHERE id=?",
                   (dump({"graph_key": "graph"}), run))
        if condition != "missing":
            when = REPLIED + 1 if condition == "outside" else CHECKPOINT
            identifier = "invalid" if condition == "identifier" else checkpoint_id(when)
            metadata = dump({"source": "loop" if condition == "loop" else "input", "step": -1})
            db.execute(
                "INSERT INTO checkpoints(thread_id,checkpoint_id,metadata) VALUES('graph',?,?)",
                (identifier, "invalid" if condition == "metadata" else metadata),
            )
        db.execute(
            "UPDATE threads SET last_user_message_at=?,last_message_at=?",
            (CREATED if condition == "exact" else None, REPLIED),
        )
    return run


def test_deep_legacy_age_is_estimated_once_without_changing_reply_time(tmp_path):
    store = DeepDatabase(tmp_path / "core.db")
    seed(store)
    store.initialize()
    with store.read() as db:
        detail = Threads.snapshot(db, "alice", "chat")
        response = summaries(db, "alice", None)
    assert detail["last_user_message_at"] is None
    assert detail["last_message_at"] == REPLIED
    assert detail["estimated_user_message_at"] == CHECKPOINT
    assert json.loads(response.body)["threads"][0]["estimated_user_message_at"] == CHECKPOINT

    store.initialize()
    with store.read() as db:
        assert summaries(db, "alice", response.headers["ETag"]).status_code == 304

    with store.write() as db:
        begin(db, "alice", "chat", "Read again", "en")
        detail = Threads.snapshot(db, "alice", "chat")
    assert detail["last_user_message_at"] > REPLIED
    assert detail["estimated_user_message_at"] is None


@pytest.mark.parametrize(
    "condition", ["missing", "outside", "loop", "exact", "steered", "metadata", "identifier"]
)
def test_deep_legacy_age_blanks_are_preserved_without_unambiguous_input(tmp_path, condition):
    store = DeepDatabase(tmp_path / "core.db")
    seed(store, condition=condition)
    store.initialize()
    with store.read() as db:
        row = Threads.snapshot(db, "alice", "chat")
    assert row["last_user_message_at"] == (CREATED if condition == "exact" else None)
    assert row["estimated_user_message_at"] is None
