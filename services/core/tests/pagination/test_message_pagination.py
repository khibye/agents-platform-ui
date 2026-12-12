from services.core.store.runs.lifecycle import add_message, begin


def seed(session, count=55):
    with session.runtime.store.write() as db:
        db.execute("INSERT INTO threads(owner,id,title,agent,created_at,last_message_at) VALUES('alice','thread','Long chat','bookstore',1,1)")
        for index in range(count):
            rid = begin(db, 'alice', 'thread', f'Question {index}', 'en')
            add_message(db, {'id': rid, 'owner': 'alice', 'thread_id': 'thread'},
                        'assistant', f'Answer {index}', {'sections': [], 'unresolved': []})
            db.execute("UPDATE runs SET status='completed' WHERE id=?", (rid,))


async def test_snapshot_bounded_and_before_pages_have_no_duplicates(session):
    seed(session)
    latest = await session.snapshot()
    assert len(latest['messages']) == 40
    assert latest['message_page']['total'] == 110
    assert latest['message_page']['has_before']
    assert not latest['message_page']['has_after']
    assert len(latest['message_index']) == 55
    ids = [m['id'] for m in latest['messages']]
    cursor = latest['message_page']['next_before']
    while cursor:
        response = await session.http.get('/v1/threads/thread/messages', params={'before': cursor})
        response.raise_for_status()
        page = response.json()
        assert len(page['messages']) <= 40
        ids = [m['id'] for m in page['messages']] + ids
        cursor = page['page']['next_before']
    assert len(ids) == len(set(ids)) == 110


async def test_around_unloaded_target_and_after_pages(session):
    seed(session)
    latest = await session.snapshot()
    target = latest['message_index'][8]['id']
    response = await session.http.get('/v1/threads/thread/messages', params={'around': target, 'limit': 10})
    assert response.status_code == 200
    block = response.json()
    assert len(block['messages']) == 10
    assert target in [m['id'] for m in block['messages']]
    assert block['page']['has_before'] and block['page']['has_after']
    newer = await session.http.get('/v1/threads/thread/messages', params={'after': block['page']['next_after'], 'limit': 10})
    assert newer.status_code == 200
    assert set(m['id'] for m in block['messages']).isdisjoint(m['id'] for m in newer.json()['messages'])


async def test_cursor_is_owner_bound_and_tamper_resistant(session):
    seed(session)
    latest = await session.snapshot()
    cursor = latest['message_page']['next_before']
    damaged = cursor[:-1] + ('x' if cursor[-1] != 'x' else 'y')
    assert (await session.http.get('/v1/threads/thread/messages', params={'before': damaged})).status_code == 422
    session.http.headers['x-user'] = 'bob'
    assert (await session.http.get('/v1/threads/thread/messages', params={'before': cursor})).status_code == 404
