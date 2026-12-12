"""Bounded message windows; model context intentionally uses a separate full-history reader."""
from fastapi import HTTPException

from services.core.store.editing.safety import edit_boundary
from services.core.store.threads.activity import ThreadActivity
from .cursors import decode, encode, position

SELECT = '''SELECT m.rowid AS position,m.rowid AS message_order,m.*,
    (SELECT COUNT(*)-1 FROM messages u WHERE u.run_id=m.run_id AND u.role='user'
     AND u.rowid<=m.rowid) AS turn_index
    FROM messages m JOIN runs r ON r.id=m.run_id
    WHERE r.owner=? AND r.thread_id=?'''


def window(db, owner, thread, *, before=None, after=None, around=None, limit=40):
    if sum(value is not None for value in (before, after, around)) > 1:
        raise HTTPException(422, 'Choose one message boundary')
    if around is not None:
        anchor = position(db, owner, thread, around)
        older = list(db.execute(SELECT + ' AND m.rowid<? ORDER BY m.rowid DESC LIMIT ?',
                                (owner, thread, anchor, limit // 2)))
        newer = list(db.execute(SELECT + ' AND m.rowid>=? ORDER BY m.rowid LIMIT ?',
                                (owner, thread, anchor, limit - len(older))))
        return [*reversed(older), *newer]
    anchor = decode(db, owner, thread, before or after) if before or after else None
    predicate = ' AND m.rowid<?' if before else ' AND m.rowid>?' if after else ''
    params = (owner, thread, anchor, limit) if anchor is not None else (owner, thread, limit)
    rows = list(db.execute(SELECT + predicate +
                          (' ORDER BY m.rowid LIMIT ?' if after else ' ORDER BY m.rowid DESC LIMIT ?'), params))
    return rows if after else list(reversed(rows))


def metadata(db, owner, thread, rows):
    total = db.execute('''SELECT COUNT(*) FROM messages m JOIN runs r ON r.id=m.run_id
        WHERE r.owner=? AND r.thread_id=?''', (owner, thread)).fetchone()[0]
    generation = db.execute('''SELECT COALESCE(MAX(rowid),0) FROM runs
        WHERE owner=? AND thread_id=? AND status='superseded' ''', (owner, thread)).fetchone()[0]
    start = encode(db, owner, thread, rows[0]['id']) if rows else None
    end = encode(db, owner, thread, rows[-1]['id']) if rows else None
    has_before = edge_exists(db, owner, thread, rows[0]['position'], '<') if rows else False
    has_after = edge_exists(db, owner, thread, rows[-1]['position'], '>') if rows else False
    return dict(total=total, generation=generation, start_cursor=start, end_cursor=end,
                has_before=has_before, has_after=has_after,
                next_before=start if has_before else None, next_after=end if has_after else None)


def edge_exists(db, owner, thread, boundary, comparison):
    return db.execute('''SELECT 1 FROM messages m JOIN runs r ON r.id=m.run_id
        WHERE r.owner=? AND r.thread_id=? AND m.rowid''' + comparison + '? LIMIT 1',
        (owner, thread, boundary)).fetchone() is not None


def page(db, owner, thread, **options):
    rows = window(db, owner, thread, **options)
    activity = ThreadActivity(db, owner, thread, run_ids={row['run_id'] for row in rows})
    through, uncertain = edit_boundary(db, owner, thread)
    messages = [{**message, 'can_edit': message['role'] == 'user'
                 and not uncertain and message['message_order'] > through}
                for message in activity.messages(rows)]
    revision = db.execute('SELECT revision FROM threads_revision WHERE owner=? AND id=?',
                          (owner, thread)).fetchone()[0]
    return dict(thread_id=thread, messages=messages, page=metadata(db, owner, thread, rows),
                revision=revision)


def index(db, owner, thread):
    through, uncertain = edit_boundary(db, owner, thread)
    return [{**dict(row), 'can_edit': not uncertain and row['position'] > through}
            for row in db.execute('''SELECT m.id,m.rowid AS position,
        substr(m.content,1,120) AS preview FROM messages m JOIN runs r ON r.id=m.run_id
        WHERE r.owner=? AND r.thread_id=? AND m.role='user' ORDER BY m.rowid''', (owner, thread))]
