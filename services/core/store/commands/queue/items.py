from fastapi import HTTPException

from services.core.store.database import new_id
from services.core.store.runs.lifecycle import conflict


def revision(db, owner, thread):
    db.execute(
        "UPDATE threads SET queue_revision=queue_revision+1 WHERE owner=? AND id=?", (owner, thread)
    )


def queued(db, owner, thread, item_id):
    item = db.execute(
        "SELECT * FROM queue WHERE owner=? AND thread_id=? AND id=?", (owner, thread, item_id)
    ).fetchone()
    if not item:
        raise HTTPException(404, "Queued message not found")
    return item


def pop(db, owner, thread, item):
    db.execute(
        "DELETE FROM queue WHERE owner=? AND thread_id=? AND id=?", (owner, thread, item["id"])
    )
    revision(db, owner, thread)
    return item["text"]


def edit_items(db, owner, thread, cmd):
    ids = [
        r[0]
        for r in db.execute(
            "SELECT id FROM queue WHERE owner=? AND thread_id=? ORDER BY position", (owner, thread)
        )
    ]
    if cmd.action == "add":
        if not cmd.text or len(ids) >= 100:
            raise HTTPException(422, "A queue accepts up to 100 non-empty messages")
        item_id = new_id()
        db.execute(
            "INSERT INTO queue VALUES(?,?,?,?,0,?,?)",
            (item_id, owner, thread, cmd.text, len(ids), cmd.locale),
        )
        ids.append(item_id)
    else:
        item = queued(db, owner, thread, cmd.id)
        if cmd.action == "remove":
            db.execute("DELETE FROM queue WHERE id=?", (item["id"],))
            ids.remove(item["id"])
        elif cmd.action == "move":
            if cmd.index is None or cmd.index >= len(ids):
                raise HTTPException(422, "Invalid queue position")
            ids.remove(item["id"])
            ids.insert(cmd.index, item["id"])
        elif cmd.action == "edit":
            if item["editing"]:
                conflict("This item is already being edited")
            db.execute("UPDATE queue SET editing=1 WHERE id=?", (item["id"],))
        else:
            if not item["editing"] or (cmd.action == "save" and not cmd.text):
                conflict("Begin editing this message first")
            db.execute(
                "UPDATE queue SET editing=0,text=? WHERE id=?",
                (cmd.text if cmd.action == "save" else item["text"], item["id"]),
            )
    db.executemany("UPDATE queue SET position=? WHERE id=?", enumerate(ids))
    revision(db, owner, thread)
