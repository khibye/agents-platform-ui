"""Conversation deletion safeguards shared by single-chat and folder deletion."""

import sqlite3

from fastapi import HTTPException


def require_inactive(db: sqlite3.Connection, owner: str, thread_id: str):
    running = db.execute(
        """SELECT 1 FROM runs WHERE owner=? AND thread_id=? AND (
            status IN ('running','approval') OR
            (status IN ('failed','stopped') AND json_extract(state, '$.stage')='approved')
        ) LIMIT 1""",
        (owner, thread_id),
    ).fetchone()
    if running:
        raise HTTPException(409, "Complete the pending operation or confirm the run has stopped before managing this conversation.")


def delete_thread(db: sqlite3.Connection, owner: str, thread_id: str):
    require_inactive(db, owner, thread_id)
    db.execute("INSERT INTO deleted_threads(owner,id) VALUES(?,?)", (owner, thread_id))
    db.execute("DELETE FROM threads WHERE owner=? AND id=?", (owner, thread_id))
