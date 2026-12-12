"""Opaque keyset boundaries signed for one account and chat."""
import base64
import hashlib
import hmac
import json

from fastapi import HTTPException


def encode(db, owner, thread, message_id):
    payload = base64.urlsafe_b64encode(json.dumps([thread, message_id]).encode()).decode().rstrip('=')
    secret = db.execute('SELECT secret FROM pagination_secret WHERE id=1').fetchone()[0]
    signature = hmac.new(secret, f'{owner}:{payload}'.encode(), hashlib.sha256).hexdigest()
    return f'{payload}.{signature}'


def decode(db, owner, thread, cursor):
    try:
        payload, signature = cursor.split('.')
        secret = db.execute('SELECT secret FROM pagination_secret WHERE id=1').fetchone()[0]
        expected = hmac.new(secret, f'{owner}:{payload}'.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            raise ValueError('signature')
        parsed = json.loads(base64.urlsafe_b64decode(payload + '=' * (-len(payload) % 4)))
        if not isinstance(parsed, list) or len(parsed) != 2 or parsed[0] != thread:
            raise ValueError('scope')
        if not isinstance(parsed[1], str):
            raise ValueError('message')
    except (ValueError, TypeError, UnicodeDecodeError) as exc:
        raise HTTPException(422, 'Invalid chat message cursor') from exc
    return position(db, owner, thread, parsed[1], stale=True)


def position(db, owner, thread, message_id, *, stale=False):
    row = db.execute('''SELECT m.rowid FROM messages m JOIN runs r ON r.id=m.run_id
        WHERE r.owner=? AND r.thread_id=? AND m.id=?''', (owner, thread, message_id)).fetchone()
    if not row:
        raise HTTPException(409 if stale else 404,
                            'This message changed. Reload the chat.' if stale else 'Message not found')
    return row[0]
