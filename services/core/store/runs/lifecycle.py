import hashlib
import json

from fastapi import HTTPException
from services.core.store.database import dump, new_id, now_ms
from services.core.store.threads.snapshot import Threads


def event(db, run_id, kind, payload):
    db.execute(
        """INSERT INTO events(run_id,kind,payload,run_version)
           SELECT id,?,?,version FROM runs WHERE id=?""",
        (kind, dump(payload), run_id),
    )


def conflict(reason):
    raise HTTPException(409, reason)


def active_run(db, owner, thread, run_id):
    if Threads.get(db, owner, thread)["archived"]:
        conflict("Restore the conversation before continuing.")
    row = Threads.current(db, owner, thread)
    if not row or row["id"] != run_id:
        conflict("The active run changed. Refresh this conversation.")
    return row


def add_message(db, run, role, text, result=None, decision=None):
    sent_at = now_ms()
    db.execute(
        "INSERT INTO messages(id,run_id,role,content,result,decision,sent_at) VALUES(?,?,?,?,?,?,?)",
        (new_id(), run["id"], role, text, dump(result) if result else None, decision, sent_at),
    )
    user_sent_at = sent_at if role == "user" else None
    db.execute(
        """UPDATE threads SET last_message_at=:sent_at,
           last_user_message_at=COALESCE(:user_sent_at,last_user_message_at),
           estimated_user_message_at=CASE WHEN :user_sent_at IS NULL
                                          THEN estimated_user_message_at END
           WHERE owner=:owner AND id=:thread""",
        {
            "sent_at": sent_at,
            "user_sent_at": user_sent_at,
            "owner": run["owner"],
            "thread": run["thread_id"],
        },
    )
    return sent_at


def begin(db, owner, thread, prompt, locale):
    run_id = new_id()
    db.execute(
        "INSERT INTO runs(id,owner,thread_id,status,prompt,locale) VALUES(?,?,?,'running',?,?)",
        (run_id, owner, thread, prompt, locale),
    )
    add_message(db, {"id": run_id, "owner": owner, "thread_id": thread}, "user", prompt)
    event(db, run_id, "started", {})
    return run_id


def has_turn_receipt(db, run_id):
    row = db.execute(
        """SELECT 1 FROM events WHERE run_id=? AND kind='tool_decision' AND cursor >
        (SELECT COALESCE(MAX(cursor),0) FROM events WHERE run_id=? AND kind='steered')
        LIMIT 1""",
        (run_id, run_id),
    ).fetchone()
    return row is not None


def preserve_message(db, prev, state):
    result = state.get("result") or state.get("tool_outcome")
    if result:
        add_message(
            db,
            prev,
            "assistant",
            "\n\n".join(s["content"] for s in result["sections"]),
            result,
            state.get("decision"),
        )
    elif prev["partial"] or has_turn_receipt(db, prev["id"]):
        # A new prompt needs its own turn even when the prior reply is only a review receipt.
        add_message(db, prev, "assistant", prev["partial"] or "", decision=state.get("decision"))


def start(db, owner, cmd):
    if cmd.messages[-1].role != "user":
        raise HTTPException(422, "The final message must be a user message")
    if db.execute(
        "SELECT 1 FROM deleted_threads WHERE owner=? AND id=?", (owner, cmd.thread_id)
    ).fetchone():
        raise HTTPException(410, "Conversation deleted")
    prompt = cmd.messages[-1].content
    db.execute(
        """INSERT INTO threads(owner,id,title,agent,created_at,last_message_at)
                  VALUES(?,?,?,?,?,?) ON CONFLICT(owner,id) DO NOTHING""",
        (owner, cmd.thread_id, " ".join(prompt.split())[:64], cmd.model, now_ms(), now_ms()),
    )
    row = Threads.get(db, owner, cmd.thread_id)
    if row["archived"] or row["agent"] != cmd.model:
        conflict("Conversation is unavailable")
    prev = Threads.current(db, owner, cmd.thread_id)
    if prev and prev["status"] in ("running", "approval"):
        conflict("An active run already exists. Queue or steer a message.")
    if prev and prev["status"] in ("stopped", "failed"):
        state = json.loads(prev["state"])
        if state.get("stage") in ("approved", "saved") and not state.get("result"):
            conflict("Continue to reconcile the approved reservation first.")
        preserve_message(db, prev, state)
    return begin(db, owner, cmd.thread_id, prompt, cmd.locale)


def command(db, owner, thread, body, apply, *, discriminator=None):
    identity = [thread, type(body).__name__, body.model_dump()]
    if discriminator is not None:
        identity = [*identity, discriminator]
    fingerprint = hashlib.sha256(dump(identity).encode()).hexdigest()
    row = db.execute(
        "SELECT * FROM commands WHERE owner=? AND request_id=?", (owner, body.request_id)
    ).fetchone()
    if row:
        if row["fingerprint"] != fingerprint:
            conflict("Request identifier was already used for a different command")
        return row["run_id"]
    run_id = apply()
    db.execute(
        "INSERT INTO commands VALUES(?,?,?,?,?)",
        (owner, body.request_id, thread, fingerprint, run_id),
    )
    return run_id
