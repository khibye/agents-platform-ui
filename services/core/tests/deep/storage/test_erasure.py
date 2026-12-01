import sqlite3

import pytest
from services.core.api.contracts import Completion
from services.core.deep.storage.database import DeepDatabase
from services.core.store.database import dump
from services.core.store.runs.lifecycle import start
from services.workspace.history.repository import ThreadMetadataRepository


def checkpoint(db, key):
    db.execute("INSERT INTO checkpoints(thread_id,checkpoint_id) VALUES(?, 'step')", (key,))
    db.execute(
        "INSERT INTO writes(thread_id,checkpoint_id,task_id,idx,channel) VALUES(?, 'step','a',0,'out')",
        (key,),
    )


def test_delete_erases_all_graphs_even_after_steering_and_rejects_late_writes(tmp_path):
    store = DeepDatabase(tmp_path / "core.db")
    with store.write() as db:
        for owner, keys in (("alice", ["old", "current"]), ("bob", ["other"])):
            body = Completion(model="bookstore", thread_id="chat", stream=True,
                              messages=[{"role": "user", "content": "Read catalog"}])
            run = start(db, owner, body)
            for key in keys:
                db.execute("UPDATE runs SET state=? WHERE id=?", (dump({"graph_key": key}), run))
                checkpoint(db, key)
            db.execute("UPDATE runs SET status='completed' WHERE id=?", (run,))

    ThreadMetadataRepository(store.connect).delete("alice", "chat", 0)
    with store.read() as db:
        for table in ("checkpoints", "writes"):
            assert [row[0] for row in db.execute(f"SELECT thread_id FROM {table}")] == ["other"]
        with pytest.raises(sqlite3.IntegrityError):
            checkpoint(db, "old")
