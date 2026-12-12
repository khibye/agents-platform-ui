"""Durable, fail-closed write fences independent of the visible transcript."""
from contextvars import ContextVar
import hashlib
import json

from services.core.store.database import new_id

execution_scope = ContextVar('dangerous_execution_scope', default=None)


def record_dangerous(name, operation_id=None):
    scope = execution_scope.get()
    if scope is None:
        return None  # Standalone graph tools have no workspace conversation to edit.
    from services.core.store.runs.checkpoints import Checkpoints
    store, run = scope
    with store.write() as db:
        Checkpoints.check(db, run)
        anchor = db.execute(
            "SELECT MAX(rowid) FROM messages WHERE run_id=? AND role='user'", (run['id'],)
        ).fetchone()[0]
        if anchor is None:
            raise RuntimeError('Dangerous operation has no durable user turn')
        marker = hashlib.sha256(json.dumps([run['owner'], run['thread_id'], run['id'],
                                            name, operation_id]).encode()).hexdigest() \
            if operation_id else new_id()
        db.execute('''INSERT INTO dangerous_executions VALUES(?,?,?,?,?,?)
                   ON CONFLICT(id) DO UPDATE SET status='inflight',
                   message_order=MAX(message_order,excluded.message_order)''',
                   (marker, run['owner'], run['thread_id'], anchor, name, 'inflight'))
        # Eligibility changes before the external call, including uncertain failures.
        db.execute('UPDATE runs SET status=status WHERE id=?', (run['id'],))
    return marker


def edit_boundary(db, owner, thread):
    ledger = db.execute("""SELECT COALESCE(MAX(message_order),0),
        COALESCE(MAX(status IN ('inflight','uncertain')),0) FROM dangerous_executions
        WHERE owner=? AND thread_id=?""", (owner, thread)).fetchone()
    approved = db.execute("""SELECT COALESCE(MAX(m.rowid),0) FROM runs r
        JOIN messages m ON m.run_id=r.id WHERE r.owner=? AND r.thread_id=? AND m.role='user'
        AND json_extract(r.state,'$.stage') IN ('authorized','approved','saved')""",
        (owner, thread)).fetchone()[0]
    return max(ledger[0], approved), bool(ledger[1])


def blocked(db, owner, thread, anchor):
    through, uncertain = edit_boundary(db, owner, thread)
    return uncertain or anchor <= through


async def dangerous_call(name, gateway, args, token):
    marker = record_dangerous(name, args.get("request_id"))
    try:
        result = await gateway.call(name, args, token)
    except BaseException:
        finish(marker, 'uncertain')
        raise
    finish(marker, 'completed')
    return result


def finish(marker, status):
    scope = execution_scope.get()
    if marker is None or scope is None:
        return
    store, run = scope
    with store.write() as db:
        latest = db.execute("""SELECT COALESCE(MAX(m.rowid),0) FROM messages m
            JOIN runs r ON r.id=m.run_id WHERE r.owner=? AND r.thread_id=? AND m.role='user'""",
            (run['owner'], run['thread_id'])).fetchone()[0]
        db.execute('UPDATE dangerous_executions SET status=?,message_order=MAX(message_order,?) WHERE id=?',
                   (status, latest, marker))
        db.execute('UPDATE runs SET status=status WHERE id=?', (run['id'],))
