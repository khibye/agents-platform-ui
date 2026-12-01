import json

from fastapi import HTTPException
from services.core.engine.locales.copy import Copy
from services.core.store.database import dump
from services.core.store.runs.lifecycle import (
    active_run,
    add_message,
    conflict,
    event,
    preserve_message,
)
from services.core.store.threads.snapshot import Threads

from .decisions import changed, resume
from .queue.items import pop, queued


def steer(db, owner, thread, run, state, cmd):
    text = cmd.text
    if cmd.queue_id:
        thread_row = Threads.get(db, owner, thread)
        if (
            cmd.expected_queue_revision is not None
            and cmd.expected_queue_revision != thread_row["queue_revision"]
        ):
            conflict("The queued message changed. Review the current wording.")
        item = queued(db, owner, thread, cmd.queue_id)
        if item["editing"]:
            conflict("Save or cancel the queued edit before steering")
        text = pop(db, owner, thread, item)
    if not text:
        raise HTTPException(422, "A steering message is required")
    preserve_message(db, run, state)
    add_message(db, run, "user", text)
    db.execute("UPDATE runs SET prompt=?,partial='' WHERE id=?", (text, run["id"]))
    changed(db, run, "running", {}, "steered", {"text": text})


def control(db, owner, thread, cmd):
    run = active_run(db, owner, thread, cmd.run_id)
    if cmd.expected_run_version is not None and cmd.expected_run_version != run["version"]:
        conflict("Another command changed this run. Refresh this conversation.")
    state = json.loads(run["state"])
    status = run["status"]
    if cmd.action == "resume":
        resume(db, run, state, cmd)
    elif cmd.action == "stop" and status == "running":
        if state.get("stage") in ("approved", "saved") and "result" not in state:
            if state.get("stop_requested"):
                return run["id"]
            # Updating status invalidates summary ETags without superseding the
            # worker responsible for obtaining the receipt.
            db.execute(
                "UPDATE runs SET state=?, status='running' WHERE id=?",
                (dump({**state, "stop_requested": True}), run["id"]),
            )
            event(
                db,
                run["id"],
                "progress",
                {"text": Copy(run["locale"])("stopping_reservation")},
            )
        else:
            changed(db, run, "stopped", state, "stopped", {})
    elif cmd.action == "continue" and status in ("stopped", "failed"):
        changed(db, run, "running", {**state, "stop_requested": False}, "started", {})
    elif cmd.action == "steer" and status in ("running", "stopped"):
        if state.get("stage") in ("approved", "saved") and not state.get("result"):
            conflict("Wait for the approved reservation to be reconciled")
        steer(db, owner, thread, run, state, cmd)
    else:
        conflict("This command is unavailable for the current run")
    return run["id"]
