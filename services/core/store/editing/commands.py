"""Replace a safe suffix with a fresh run rebuilt from the retained conversation."""
from fastapi import HTTPException

from services.core.store.runs.lifecycle import begin, conflict
from services.core.store.threads.snapshot import Threads
from .safety import blocked


def edit(db, owner, thread, message_id, body):
    row = Threads.get(db, owner, thread)
    message = db.execute('''SELECT m.rowid AS position,m.* FROM messages m JOIN runs r ON r.id=m.run_id
        WHERE r.owner=? AND r.thread_id=? AND m.id=?''', (owner, thread, message_id)).fetchone()
    current = Threads.current(db, owner, thread)
    revision = db.execute('SELECT revision FROM threads_revision WHERE owner=? AND id=?',
                          (owner, thread)).fetchone()[0]
    if (revision != body.expected_revision or not current or current['id'] != body.run_id
            or current['version'] != body.expected_run_version):
        conflict('The conversation changed. Refresh before editing this message.')
    if not message:
        raise HTTPException(404, 'Message not found')
    if row['archived'] or message['role'] != 'user' or blocked(db, owner, thread, message['position']):
        conflict('This message cannot be edited because later work may have changed a system.')
    # Fence every replaced worker before releasing the transaction. Keep run/event records
    # and write receipts: replacing transcript text must never erase side-effect history.
    affected = db.execute('''SELECT DISTINCT run_id FROM messages
        WHERE rowid>=? AND run_id IN(SELECT id FROM runs WHERE owner=? AND thread_id=?)''',
        (message['position'], owner, thread)).fetchall()
    for run in affected:
        db.execute("UPDATE runs SET status='superseded',version=version+1 WHERE id=?", (run[0],))
    db.execute('''DELETE FROM messages WHERE rowid>=?
        AND run_id IN(SELECT id FROM runs WHERE owner=? AND thread_id=?)''',
        (message['position'], owner, thread))
    # Fence stale queue commands even when there are no follow-ups to hold.
    db.execute(
        """UPDATE threads SET queue_revision=queue_revision+1,
               queue_paused=queue_paused OR EXISTS (
                   SELECT 1 FROM queue WHERE owner=threads.owner AND thread_id=threads.id
               )
           WHERE owner=? AND id=?""",
        (owner, thread),
    )
    return begin(db, owner, thread, body.text, body.locale)
