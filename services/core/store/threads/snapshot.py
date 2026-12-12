import json

from fastapi import HTTPException

from .activity import ThreadActivity
from .pagination.pages import page, index


class Threads:
    @staticmethod
    def get(db, owner, thread):
        row = db.execute("SELECT * FROM threads WHERE owner=? AND id=?", (owner, thread)).fetchone()
        if not row:
            raise HTTPException(404, "Conversation not found")
        return row

    @staticmethod
    def current(db, owner, thread):
        return db.execute(
            "SELECT * FROM runs WHERE owner=? AND thread_id=? ORDER BY rowid DESC LIMIT 1",
            (owner, thread),
        ).fetchone()

    @classmethod
    def snapshot(cls, db, owner, thread):
        row = cls.get(db, owner, thread)
        run = cls.current(db, owner, thread)
        activity = ThreadActivity(db, owner, thread, run_ids={run["id"]} if run else set())
        message_window = page(db, owner, thread)
        queue = db.execute(
            "SELECT * FROM queue WHERE owner=? AND thread_id=? ORDER BY position", (owner, thread)
        )
        cursor = db.execute(
            """SELECT COALESCE(MAX(e.cursor),0) FROM events e JOIN runs r ON r.id=e.run_id
            WHERE r.owner=? AND r.thread_id=?""",
            (owner, thread),
        ).fetchone()[0]
        return {
            "id": thread,
            "title": row["title"],
            "agent_id": row["agent"],
            "folder_id": row["folder_id"],
            "archived": bool(row["archived"]),
            "bookmarks": json.loads(row["bookmarks"]),
            "last_message_at": row["last_message_at"],
            "last_user_message_at": row["last_user_message_at"],
            "estimated_user_message_at": row["estimated_user_message_at"],
            "metadataRevision": row["metadata_revision"],
            "messages": message_window["messages"],
            "message_page": message_window["page"],
            "message_index": index(db, owner, thread),
            "queue": [
                {"id": q["id"], "text": q["text"], "editing": bool(q["editing"])} for q in queue
            ],
            "run": cls.run_snapshot(activity, run) if run else None,
            "queue_revision": row["queue_revision"],
            "queue_paused": bool(row["queue_paused"]),
            "cursor": cursor,
            "revision": db.execute(
                "SELECT revision FROM threads_revision WHERE owner=? AND id=?", (owner, thread)
            ).fetchone()[0],
        }

    @staticmethod
    def run_snapshot(activity, run):
        state = json.loads(run["state"])
        return {
            "id": run["id"],
            "status": run["status"],
            "version": run["version"],
            "partial": run["partial"],
            **activity.latest(run["id"], state.get("decision")),
            "error": run["error"],
            "stop_requested": run["status"] == "running" and bool(state.get("stop_requested")),
            "interrupt": state.get("interrupt") if run["status"] == "approval" else None,
        }

    @classmethod
    def list(cls, db, owner):
        rows = db.execute(
            "SELECT id FROM threads WHERE owner=? ORDER BY last_message_at DESC,rowid DESC",
            (owner,),
        )
        return [cls.snapshot(db, owner, r[0]) for r in rows]
