from contextlib import closing
import sqlite3

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from types import SimpleNamespace

from services.workspace.conversations import metadata_router


@pytest.fixture
def api(tmp_path):
    def connect():
        db = sqlite3.connect(tmp_path / "core.db")
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        return db

    with closing(connect()) as db, db:
        db.executescript("""
            CREATE TABLE threads(owner TEXT,id TEXT,title TEXT,archived INTEGER,bookmarks TEXT,
              metadata_revision INTEGER,folder_id TEXT,PRIMARY KEY(owner,id));
            CREATE TABLE deleted_threads(owner TEXT,id TEXT,PRIMARY KEY(owner,id));
            CREATE TABLE runs(owner TEXT,thread_id TEXT,status TEXT,state TEXT DEFAULT '{}',
              FOREIGN KEY(owner,thread_id) REFERENCES threads(owner,id) ON DELETE CASCADE);
        """)
        db.executemany("INSERT INTO threads VALUES (?,?,'Original',0,'[]',0,NULL)",
                       [("alice", "a"), ("bob", "private")])
    app = FastAPI()
    app.include_router(metadata_router(connect, lambda: SimpleNamespace(subject="alice")))
    return TestClient(app), connect


def test_rename_bookmark_and_stale_writes(api):
    client, _ = api
    r = client.patch("/v1/threads/a", json={"revision": 0, "title": "שלום",
                                            "bookmark": {"key": "m0", "active": True}})
    assert r.status_code == 200, r.text
    assert r.json() == {"id": "a", "title": "שלום", "archived": False, "bookmarks": ["m0"], "metadataRevision": 1, "folder_id": None}
    assert client.delete("/v1/threads/a?revision=0").status_code == 409
    assert client.patch("/v1/threads/a", json={"revision": 0, "archived": True}).status_code == 409
    r = client.patch("/v1/threads/a", json={"revision": 1, "bookmark": {"key": "m0", "active": False}})
    assert r.json()["bookmarks"] == []
    assert client.delete("/v1/threads/a?revision=2").status_code == 204
    assert client.delete("/v1/threads/a?revision=2").status_code == 404


def test_no_cross_user_access(api):
    client, _ = api
    assert client.patch("/v1/threads/private", json={"revision": 0, "title": "x"}).status_code == 404
    assert client.delete("/v1/threads/private?revision=0").status_code == 404


@pytest.mark.parametrize("status", ["running", "approval"])
def test_live_thread_cannot_be_archived_or_deleted(api, status):
    client, connect = api
    with closing(connect()) as db, db:
        db.execute("INSERT INTO runs(owner,thread_id,status) VALUES ('alice','a',?)", (status,))
    assert client.delete("/v1/threads/a?revision=0").status_code == 409
    assert client.patch("/v1/threads/a", json={"revision": 0, "archived": True}).status_code == 409
    assert client.patch("/v1/threads/a", json={"revision": 0, "title": "Renamed"}).status_code == 200


def test_terminal_thread_is_deletable_with_cascade(api):
    client, connect = api
    with closing(connect()) as db, db:
        db.execute("INSERT INTO runs(owner,thread_id,status) VALUES ('alice','a','stopped')")
    assert client.patch("/v1/threads/a", json={"revision": 0, "archived": True}).json()["archived"]
    assert client.delete("/v1/threads/a?revision=1").status_code == 204
    with closing(connect()) as db, db:
        assert not db.execute("SELECT * FROM runs").fetchall()
        assert db.execute("SELECT 1 FROM deleted_threads WHERE owner='alice' AND id='a'").fetchone()

def test_cannot_discard_unreconciled_approved_write(api):
    client, connect = api
    with closing(connect()) as db, db:
        db.execute("INSERT INTO runs VALUES ('alice','a','failed',?)", ('{"stage":"approved"}',))
    assert client.delete("/v1/threads/a?revision=0").status_code == 409
    assert client.patch("/v1/threads/a", json={"revision": 0,"archived": True}).status_code == 409
