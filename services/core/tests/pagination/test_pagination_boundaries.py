from services.core.store.database import new_id
from services.core.store.runs.lifecycle import add_message, begin
from services.core.tests.pagination.test_message_pagination import seed


async def test_append_keeps_old_boundaries_and_full_model_context(session):
    from services.core.deep.runtime.history import history_inputs
    seed(session)
    original = await session.snapshot()
    with session.runtime.store.write() as db:
        rid = begin(db, 'alice', 'thread', 'Latest question', 'en')
        run = {'id': rid, 'owner': 'alice', 'thread_id': 'thread'}
        add_message(db, run, 'assistant', 'Latest answer')
        db.execute("UPDATE runs SET status='completed' WHERE id=?", (rid,))
    response = await session.http.get('/v1/threads/thread/messages',
        params={'after': original['message_page']['end_cursor']})
    assert response.status_code == 200
    result = response.json()
    assert [m['content'] for m in result['messages']] == ['Latest question', 'Latest answer']
    assert result['page']['generation'] == original['message_page']['generation']
    assert result['revision'] > original['revision']
    previous = await session.http.get('/v1/threads/thread/messages',
        params={'before': original['message_page']['next_before']})
    assert previous.status_code == 200
    assert set(m['id'] for m in previous.json()['messages']).isdisjoint(
        m['id'] for m in original['messages'])
    assert len(history_inputs(session.runtime.store, run)) == 112


async def test_edited_suffix_invalidates_deleted_cursor_but_retains_earlier_boundary(session):
    seed(session)
    original = await session.snapshot()
    retained = await session.http.get('/v1/threads/thread/messages',
        params={'around': original['message_index'][2]['id'], 'limit': 4})
    old_cursor = original['message_page']['start_cursor']
    target = original['message_index'][10]['id']
    response = await session.http.post(f'/v1/threads/thread/messages/{target}/edit', json={
        'request_id': new_id(), 'text': 'Check Piranesi at West',
        'expected_revision': original['revision'], 'run_id': original['run']['id'],
        'expected_run_version': original['run']['version'], 'locale': 'en'})
    assert response.status_code == 200
    assert response.json()['message_page']['generation'] != original['message_page']['generation']
    deleted = await session.http.get('/v1/threads/thread/messages', params={'before': old_cursor})
    assert deleted.status_code == 409
    earlier = await session.http.get('/v1/threads/thread/messages',
        params={'before': retained.json()['page']['start_cursor']})
    assert earlier.status_code == 200
    assert (await session.http.get('/v1/threads/thread/messages', params={'around': target})).status_code == 404


async def test_query_validation_and_cross_chat_cursor_scope(session):
    seed(session)
    cursor = (await session.snapshot())['message_page']['start_cursor']
    await session.send(thread_id='another')
    assert (await session.http.get('/v1/threads/another/messages', params={'before': cursor})).status_code == 422
    for params in ({'before': cursor, 'after': cursor}, {'limit': 101}, {'limit': 0},
                   {'around': 'not-present'}, {'before': 'not-a-cursor'}):
        response = await session.http.get('/v1/threads/thread/messages', params=params)
        assert response.status_code in (404, 422)


async def test_compact_index_revokes_older_edit_permissions_and_cursors_survive_restart(session):
    seed(session)
    original = await session.snapshot()
    with session.runtime.store.write() as db:
        anchor = db.execute("SELECT MAX(rowid) FROM messages WHERE role='user'").fetchone()[0]
        db.execute("INSERT INTO dangerous_executions VALUES('write-marker','alice','thread',?,'reserve_book','completed')", (anchor,))
    current = await session.snapshot()
    assert not any(item['can_edit'] for item in current['message_index'])
    assert len(current['messages']) == 40
    session.runtime.store.initialize()
    response = await session.http.get('/v1/threads/thread/messages',
        params={'before': original['message_page']['start_cursor']})
    assert response.status_code == 200
    assert not any(m['can_edit'] for m in response.json()['messages'])
    assert all(set(item) == {'id', 'position', 'preview', 'can_edit'}
               for item in current['message_index'])


async def test_all_snapshot_commands_remain_bounded(session):
    seed(session)
    response = await session.queue('pause')
    assert response.status_code == 200
    assert len(response.json()['messages']) == 40
    assert response.json()['message_page']['total'] == 110
    response = await session.http.get('/v1/threads')
    assert response.status_code == 200
    assert len(response.json()['threads'][0]['messages']) == 40
