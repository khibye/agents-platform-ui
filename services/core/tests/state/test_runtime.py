import hashlib
import json

import pytest

from services.core.store.database import Database
from services.core.store.runs.lifecycle import add_message, begin
from services.core.store.threads.index import summaries
from services.core.store.threads.snapshot import Threads


@pytest.fixture
def store(tmp_path):
    return Database(tmp_path / "core.sqlite3")


def test_new_repository_has_no_phantom_threads(store):
    with store.read() as db:
        assert Threads.list(db, "charlie") == []


def test_rolls_back_on_failure(store):
    with pytest.raises(RuntimeError), store.write() as db:
        db.execute(
            "INSERT INTO threads(owner,id,title,agent,created_at,last_message_at) VALUES('u','id','title','bookstore',0,0)"
        )
        raise RuntimeError()
    with store.read() as db:
        assert Threads.list(db, "u") == []


def test_second_worker_cannot_recover_a_live_worker(store):
    with (
        store.worker_lease(),
        pytest.raises(RuntimeError, match="another Core worker"),
        store.worker_lease(),
    ):
        pytest.fail("both workers obtained the lease")
    with store.worker_lease():
        pass


def test_summary_and_snapshot_track_only_sent_user_messages(store, monkeypatch):
    now = 100
    monkeypatch.setattr("services.core.store.runs.lifecycle.now_ms", lambda: now)
    with store.write() as db:
        db.execute(
            "INSERT INTO threads(owner,id,title,agent,created_at,last_message_at) "
            "VALUES('reader','chat','Title','bookstore',0,0)"
        )
        run_id = begin(db, "reader", "chat", "First question", "en")
        run = {"id": run_id, "owner": "reader", "thread_id": "chat"}
        now = 200
        add_message(db, run, "assistant", "Answer")
        index = summaries(db, "reader", None)
        detail = Threads.snapshot(db, "reader", "chat")
        for row in (json.loads(index.body)["threads"][0], detail):
            assert row["last_message_at"] == 200
            assert row["last_user_message_at"] == 100

        now = 300
        add_message(db, run, "user", "Follow-up")
        assert Threads.snapshot(db, "reader", "chat")["last_user_message_at"] == 300
        changed_index = summaries(db, "reader", index.headers["etag"])
        assert json.loads(changed_index.body)["threads"][0]["last_user_message_at"] == 300


def test_legacy_upgrade_recovers_known_send_times_and_invalidates_old_etags(store):
    with store.write() as db:
        db.execute("ALTER TABLE threads DROP COLUMN last_user_message_at")
        db.executemany(
            "INSERT INTO threads(owner,id,title,agent,created_at,last_message_at) "
            "VALUES('reader',?,'Title','bookstore',10,?)",
            [("known", 110), ("unknown", 210), ("empty", 1)],
        )
        db.executemany(
            "INSERT INTO runs(id,owner,thread_id,status,prompt,locale) "
            "VALUES(?,'reader',?,'completed','Question','en')",
            [("known-run", "known"), ("unknown-run", "unknown")],
        )
        db.executemany(
            "INSERT INTO messages(id,run_id,role,content) VALUES(?,?,?,?)",
            [
                ("known-user", "known-run", "user", "Original prompt"),
                ("unknown-user", "unknown-run", "user", "Other prompt"),
                ("unknown-assistant", "unknown-run", "assistant", "Answer"),
            ],
        )
        revision = db.execute(
            "SELECT revision FROM owners_revision WHERE owner='reader'"
        ).fetchone()[0]
    old_tag = '"' + hashlib.sha256(f"reader\0{revision}".encode()).hexdigest() + '"'

    store.initialize()
    store.initialize()
    with store.read() as db:
        index = summaries(db, "reader", old_tag)
        assert index.status_code == 200
        rows = json.loads(index.body)["threads"]
        assert [(row["id"], row["last_user_message_at"]) for row in rows] == [
            ("unknown", None), ("known", 110), ("empty", None),
        ]
        assert Threads.snapshot(db, "reader", "unknown")["last_user_message_at"] is None
        assert summaries(db, "reader", index.headers["etag"]).status_code == 304
