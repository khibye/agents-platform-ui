import sqlite3

import pytest
from services.core.api.contracts import Completion
from services.core.deep.storage.database import DeepDatabase
from services.core.store.database import dump
from services.core.store.runs.lifecycle import start
from services.workspace.history.folders.contracts import FolderCreate
from services.workspace.history.folders.storage.repository import FolderRepository
from services.workspace.history.repository import ThreadMetadataRepository


def checkpoint(db, key):
    db.execute("INSERT INTO checkpoints(thread_id,checkpoint_id) VALUES(?, 'step')", (key,))
    db.execute(
        "INSERT INTO writes(thread_id,checkpoint_id,task_id,idx,channel) VALUES(?, 'step','a',0,'out')",
        (key,),
    )


@pytest.mark.parametrize("nested", [False, True])
def test_delete_erases_all_graphs_even_after_steering_and_rejects_late_writes(tmp_path, nested):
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

    if nested:
        folders = FolderRepository(store.connect)
        root = folders.create("alice", FolderCreate(name="Root"))
        child = folders.create("alice", FolderCreate(name="Child", parent_id=root["id"]))
        with store.write() as db:
            db.execute("UPDATE threads SET folder_id=? WHERE owner='alice' AND id='chat'", (child["id"],))
        scope = folders.preview_delete("alice", root["id"], 0)["scope"]
        folders.delete_contents("alice", root["id"], 0, scope)
    else:
        ThreadMetadataRepository(store.connect).delete("alice", "chat", 0)
    with store.read() as db:
        for table in ("checkpoints", "writes"):
            assert [row[0] for row in db.execute(f"SELECT thread_id FROM {table}")] == ["other"]
        with pytest.raises(sqlite3.IntegrityError):
            checkpoint(db, "old")
