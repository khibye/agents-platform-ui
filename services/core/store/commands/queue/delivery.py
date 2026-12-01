from services.core.store.runs.lifecycle import begin
from services.core.store.threads.snapshot import Threads

from .items import pop


def drain(db, owner, thread):
    row = Threads.get(db, owner, thread)
    if row["queue_paused"] or row["archived"]:
        return None
    head = db.execute(
        "SELECT * FROM queue WHERE owner=? AND thread_id=? ORDER BY position LIMIT 1",
        (owner, thread),
    ).fetchone()
    if not head or head["editing"]:
        return None
    return begin(db, owner, thread, pop(db, owner, thread, head), head["locale"])
