from services.core.store.runs.lifecycle import conflict
from services.core.store.threads.snapshot import Threads

from .delivery import drain
from .items import edit_items


def change(db, owner, thread, cmd):
    row = Threads.get(db, owner, thread)
    run = Threads.current(db, owner, thread)
    if row["queue_revision"] != cmd.revision or row["archived"] or run["status"] == "approval":
        conflict("Queue changed or is awaiting approval")

    if cmd.action in ("pause", "resume"):
        db.execute(
            """UPDATE threads SET queue_paused=?, queue_revision=queue_revision+1
               WHERE owner=? AND id=? AND queue_paused<>?""",
            (cmd.action == "pause", owner, thread, cmd.action == "pause"),
        )
    else:
        edit_items(db, owner, thread, cmd)
    if run["status"] == "completed":
        return drain(db, owner, thread)
    return run["id"]
