"""Rebuild model context without losing durable write knowledge or replaying tools."""
import json


def history_inputs(store, run):
    with store.read() as db:
        rows = db.execute(
            """SELECT m.rowid AS position,m.role,m.content FROM messages m JOIN runs r ON m.run_id=r.id
               WHERE r.owner=? AND r.thread_id=? ORDER BY m.rowid""",
            (run["owner"], run["thread_id"]),
        ).fetchall()
        receipts = db.execute(
            """SELECT * FROM dangerous_executions WHERE owner=? AND thread_id=?
               ORDER BY message_order,id""", (run["owner"], run["thread_id"]),
        ).fetchall()
    history = []
    for receipt in receipts:
        if receipt["message_order"] == 0:
            history.append(operation_note(receipt))
    for row in rows:
        if row["role"] != "assistant" or row["content"]:
            history.append({"role": row["role"], "content": row["content"]})
        history.extend(operation_note(receipt) for receipt in receipts
                       if receipt["message_order"] == row["position"])
    return history


def operation_note(receipt):
    known = receipt["status"] == "completed" and not receipt["id"].startswith("legacy-")
    outcome = "was already invoked and returned" if known else "may already have executed"
    return {"role": "system", "content": (
        f"Server operation history: tool {json.dumps(receipt['tool'])} {outcome} "
        "during this earlier turn. This records an invocation or uncertainty, "
        "not necessarily a successful change. Do not repeat the earlier action "
        "merely because its answer is absent. Use read-only tools to reconcile "
        "outcome details if needed; a new write requires a new user request and review."
    )}
