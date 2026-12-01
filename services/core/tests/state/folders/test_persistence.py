from contextlib import closing
import sqlite3

from services.core.store.database import Database
from services.workspace.history.folders.contracts import FolderCreate
from services.workspace.history.folders.storage.repository import FolderRepository
from services.workspace.history.models import MetadataPatch
from services.workspace.history.repository import ThreadMetadataRepository


def test_existing_history_starts_unfiled_and_membership_survives_restart(tmp_path):
    path = tmp_path / "old-core.sqlite"
    with closing(sqlite3.connect(path)) as db, db:
        db.executescript("""
            CREATE TABLE threads(owner TEXT,id TEXT,title TEXT,agent TEXT,archived INTEGER DEFAULT 0,
                bookmarks TEXT DEFAULT '[]', metadata_revision INTEGER DEFAULT 0,
                queue_revision INTEGER DEFAULT 0,created_at INTEGER,last_message_at INTEGER,
                PRIMARY KEY(owner,id));
            INSERT INTO threads(owner,id,title,agent,created_at,last_message_at)
                VALUES('alice','old','Original','bookstore',20,45);
        """)
    store = Database(path)
    with store.read() as db:
        assert db.execute("SELECT folder_id FROM threads").fetchone()[0] is None
    folder = FolderRepository(store.connect).create("alice", FolderCreate(name="Shelf"))
    ThreadMetadataRepository(store.connect).update(
        "alice", "old", MetadataPatch(revision=0, folder_id=folder["id"])
    )
    reopened = Database(path)
    with reopened.read() as db:
        row = db.execute("SELECT title,last_message_at,folder_id FROM threads").fetchone()
        assert tuple(row) == ("Original", 45, folder["id"])
    assert FolderRepository(reopened.connect).list("alice") == [folder]
