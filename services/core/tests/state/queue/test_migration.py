from services.core.store.database import Database


def test_existing_conversations_default_to_automatic_delivery(tmp_path):
    path = tmp_path / "legacy.sqlite"
    store = Database(path)
    with store.write() as db:
        db.execute("ALTER TABLE threads DROP COLUMN queue_paused")
        db.execute(
            """INSERT INTO threads(owner,id,title,agent,created_at,last_message_at)
               VALUES('reader','old','Existing chat','bookstore',0,0)"""
        )
    Database(path).initialize()
    with store.read() as db:
        row = db.execute("SELECT title, queue_paused FROM threads WHERE id='old'").fetchone()
        assert tuple(row) == ("Existing chat", 0)
