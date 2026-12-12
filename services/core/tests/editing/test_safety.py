import asyncio

import pytest

from services.core.store.database import Database
from services.core.store.editing.safety import blocked, dangerous_call, execution_scope
from services.core.store.runs.lifecycle import add_message, begin


def setup(store):
    with store.write() as db:
        db.execute("INSERT INTO threads(owner,id,title,agent,created_at,last_message_at) VALUES('a','t','T','bookstore',1,1)")
        rid = begin(db, 'a', 't', 'First', 'en')
        return dict(db.execute('SELECT * FROM runs WHERE id=?', (rid,)).fetchone())


@pytest.mark.parametrize('failure', [False, True])
async def test_inflight_write_protects_messages_sent_after_start(tmp_path, failure):
    store = Database(tmp_path / 'core.sqlite')
    run = setup(store)
    entered, release = asyncio.Event(), asyncio.Event()

    class Gateway:
        async def call(self, name, args, token):
            entered.set()
            await release.wait()
            if failure:
                raise ConnectionError('lost response')
            return {'ok': True}

    scope = execution_scope.set((store, run))
    task = asyncio.create_task(dangerous_call('write', Gateway(), {}, 'ephemeral'))
    execution_scope.reset(scope)
    await entered.wait()
    with store.write() as db:
        add_message(db, run, 'user', 'Sent during dangerous write')
        anchor = db.execute('SELECT MAX(rowid) FROM messages').fetchone()[0]
        assert blocked(db, 'a', 't', anchor)
    release.set()
    if failure:
        with pytest.raises(ConnectionError):
            await task
    else:
        await task
    with store.write() as db:
        assert blocked(db, 'a', 't', anchor)
        add_message(db, run, 'user', 'After receipt')
        newest = db.execute('SELECT MAX(rowid) FROM messages').fetchone()[0]
        assert blocked(db, 'a', 't', newest) == failure


def test_existing_database_migrates_once_and_retains_history(tmp_path):
    store = Database(tmp_path / 'core.sqlite')
    run = setup(store)
    with store.write() as db:
        db.execute('DELETE FROM editing_migrations')
        db.execute("INSERT INTO events(run_id,kind,payload) VALUES(?, 'tool_decision', ?)",
                   (run['id'], '{"tool":"write","outcome":"approved"}'))
    store.initialize()
    store.initialize()
    with store.read() as db:
        assert db.execute('SELECT COUNT(*) FROM messages').fetchone()[0] == 1
        assert db.execute('SELECT COUNT(*) FROM events').fetchone()[0] == 2
        assert db.execute('SELECT COUNT(*) FROM dangerous_executions').fetchone()[0] == 1
        assert blocked(db, 'a', 't', 1)


def legacy_pending(store, run):
    with store.write() as db:
        db.execute('DELETE FROM editing_migrations')
        cursor = db.execute(
            "INSERT INTO events(run_id,kind,payload) VALUES(?, 'tool_decision', ?)",
            (run['id'], '{"tool":"write","outcome":"approved"}')).lastrowid
        db.execute("INSERT INTO dangerous_executions VALUES('live-receipt','a','t',1,'write','uncertain')")
    return f'legacy-{cursor}'


def test_restart_recovers_partial_legacy_migration_without_losing_receipts(tmp_path):
    store = Database(tmp_path / 'core.sqlite')
    run = setup(store)
    marker = legacy_pending(store, run)
    # Previous version could commit this row then crash before recording version=1.
    with store.write() as db:
        db.execute("INSERT INTO dangerous_executions VALUES(?,'a','t',1,'write','completed')",
                   (marker,))
    store.initialize()
    store.initialize()
    with store.read() as db:
        assert db.execute('SELECT COUNT(*) FROM dangerous_executions').fetchone()[0] == 2
        assert db.execute('SELECT COUNT(*) FROM editing_migrations WHERE version=1').fetchone()[0] == 1
        assert db.execute('SELECT status FROM dangerous_executions WHERE id=?',
                          ('live-receipt',)).fetchone()[0] == 'uncertain'
        assert db.execute('SELECT COUNT(*) FROM messages').fetchone()[0] == 1
        assert db.execute('SELECT COUNT(*) FROM events').fetchone()[0] == 2


def test_legacy_migration_rolls_back_backfill_when_version_record_fails(tmp_path):
    import sqlite3
    store = Database(tmp_path / 'core.sqlite')
    run = setup(store)
    marker = legacy_pending(store, run)
    with store.write() as db:
        db.execute("""CREATE TRIGGER fail_migration BEFORE INSERT ON editing_migrations
            BEGIN SELECT RAISE(ABORT,'simulated failure'); END""")
    with pytest.raises(sqlite3.IntegrityError, match='simulated failure'):
        store.initialize()
    with store.write() as db:
        assert db.execute('SELECT COUNT(*) FROM dangerous_executions WHERE id=?', (marker,)).fetchone()[0] == 0
        assert db.execute('SELECT COUNT(*) FROM dangerous_executions').fetchone()[0] == 1
        assert db.execute('SELECT COUNT(*) FROM editing_migrations').fetchone()[0] == 0
        db.execute('DROP TRIGGER fail_migration')
    store.initialize()
    with store.read() as db:
        assert db.execute('SELECT COUNT(*) FROM dangerous_executions').fetchone()[0] == 2
