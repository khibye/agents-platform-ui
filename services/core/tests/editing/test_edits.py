import asyncio

import pytest
from services.core.store.database import new_id


async def edit(session, snapshot, message=None, **overrides):
    message = message or snapshot['messages'][0]
    body = dict(request_id=new_id(), text='Check Piranesi at North',
                expected_revision=snapshot['revision'], run_id=snapshot['run']['id'],
                expected_run_version=snapshot['run']['version'], locale='en')
    body.update(overrides)
    return await session.http.post(
        f"/v1/threads/thread/messages/{message['id']}/edit", json=body)


async def test_edit_replaces_following_turns_and_is_idempotent(session):
    await session.send()
    await session.send('Check Piranesi at West')
    before = await session.snapshot()
    assert before['messages'][0]['can_edit']
    request = new_id()
    response = await edit(session, before, request_id=request)
    assert response.status_code == 200
    after = await session.until('completed')
    assert [m['content'] for m in after['messages'] if m['role'] == 'user'] == ['Check Piranesi at North']
    again = await edit(session, before, request_id=request)
    assert again.status_code == 200
    assert again.json()['run']['id'] == response.json()['run']['id']
    assert (await edit(session, before)).status_code == 409


async def test_edit_requires_ownership_and_revision(session):
    await session.send()
    before = await session.snapshot()
    assert (await edit(session, before, expected_revision=0)).status_code == 409
    assert (await edit(session, before, expected_run_version=99)).status_code == 409
    session.http.headers['x-user'] = 'bob'
    assert (await edit(session, before)).status_code == 404


@pytest.mark.parametrize('failure', [False, True])
async def test_dangerous_execution_blocks_earlier_edits_even_after_failure(session, failure):
    await session.send()
    await session.send('Reserve Piranesi at Central')
    pending = await session.until('approval')
    session.gateway.fail_once = failure
    action = pending['run']['interrupt']
    await session.control('resume', pending['run'], interrupt_id=action['id'],
                          revision=action['revision'], decisions=[{'type': 'approve'}])
    after = await session.until('failed' if failure else 'completed')
    assert not after['messages'][0]['can_edit']
    assert (await edit(session, after)).status_code == 409
    assert len(session.gateway.receipts) == 1


async def test_rejected_action_does_not_block_edit(session):
    await session.send('Reserve Piranesi at Central')
    pending = await session.until('approval')
    action = pending['run']['interrupt']
    await session.control('resume', pending['run'], interrupt_id=action['id'],
                          revision=action['revision'], decisions=[{'type': 'reject'}])
    after = await session.until('completed')
    assert after['messages'][0]['can_edit']
    assert (await edit(session, after)).status_code == 200


async def test_edit_after_earlier_dangerous_action_is_allowed(session):
    await session.send('Reserve Piranesi at Central')
    pending = await session.until('approval')
    action = pending['run']['interrupt']
    await session.control('resume', pending['run'], interrupt_id=action['id'],
                          revision=action['revision'], decisions=[{'type': 'approve'}])
    await session.until('completed')
    await session.send('Check Piranesi at West')
    before = await session.snapshot()
    users = [m for m in before['messages'] if m['role'] == 'user']
    assert not users[0]['can_edit'] and users[1]['can_edit']
    response = await edit(session, before, users[1])
    assert response.status_code == 200
    with session.runtime.store.read() as db:
        assert db.execute('SELECT COUNT(*) FROM dangerous_executions').fetchone()[0] == 1
        assert db.execute("SELECT COUNT(*) FROM events WHERE kind='tool_decision'").fetchone()[0] == 1
    assert len(session.gateway.receipts) == 1


@pytest.mark.parametrize('paused', [False, True])
async def test_edit_keeps_empty_queue_delivery_preference(session, paused):
    await session.send()
    if paused:
        (await session.queue('pause')).raise_for_status()
    before = await session.snapshot()
    response = await edit(session, before)
    response.raise_for_status()
    for snapshot in (response.json(), await session.until('completed')):
        assert snapshot['queue'] == []
        assert snapshot['queue_paused'] is paused
        assert snapshot['queue_revision'] == before['queue_revision'] + 1
    stale = await session.queue('add', text='Old follow-up', revision=before['queue_revision'])
    assert stale.status_code == 409


async def test_concurrent_edits_replace_once_without_pausing_empty_queue(session):
    await session.send()
    before = await session.snapshot()
    results = await asyncio.gather(edit(session, before), edit(session, before))
    assert sorted(r.status_code for r in results) == [200, 409]
    after = await session.until('completed')
    assert not after['queue_paused']
    assert after['queue_revision'] == before['queue_revision'] + 1
    assert len([m for m in after['messages'] if m['role'] == 'user']) == 1


async def test_edit_holds_existing_followups_in_order_until_resume(session):
    session.runtime.step = 0.15
    pending = asyncio.create_task(session.send())
    run = (await session.until('running'))['run']
    (await session.control('stop', run)).raise_for_status()
    await pending
    session.runtime.step = 0.01
    prompts = ['Check Piranesi at West', 'Check Piranesi at Central']
    for text in prompts:
        (await session.queue('add', text=text)).raise_for_status()
    before = await session.snapshot()
    assert not before['queue_paused']
    response = await edit(session, before)
    response.raise_for_status()
    for snapshot in (response.json(), await session.until('completed')):
        assert snapshot['queue_paused']
        assert snapshot['queue'] == before['queue']
        assert snapshot['queue_revision'] == before['queue_revision'] + 1
    (await session.queue('resume')).raise_for_status()
    final = await session.until('completed')
    assert not final['queue']
    users = [m['content'] for m in final['messages'] if m['role'] == 'user']
    assert users == ['Check Piranesi at North', *prompts]


async def test_edit_read_only_worker_fences_late_dangerous_call(session):
    from services.core.store.editing.safety import execution_scope, record_dangerous
    from services.core.store.runs.checkpoints import Superseded
    await session.send()
    before = await session.snapshot()
    with session.runtime.store.read() as db:
        old = db.execute('SELECT * FROM runs WHERE id=?', (before['run']['id'],)).fetchone()
    assert (await edit(session, before)).status_code == 200
    scope = execution_scope.set((session.runtime.store, old))
    try:
        with pytest.raises(Superseded):
            record_dangerous('reserve_book')
    finally:
        execution_scope.reset(scope)
    with session.runtime.store.read() as db:
        assert db.execute('SELECT COUNT(*) FROM dangerous_executions').fetchone()[0] == 0


async def test_edit_while_read_only_run_is_running(session):
    session.runtime.step = 0.15
    pending_request = asyncio.create_task(session.send())
    before = await session.until('running')
    assert before['messages'][0]['can_edit']
    response = await edit(session, before)
    assert response.status_code == 200
    after = await session.until('completed')
    await pending_request
    assert after['messages'][0]['content'] == 'Check Piranesi at North'
    assert len(after['messages']) == 2


async def test_reconciled_lost_receipt_allows_later_prompt_edits(session):
    await session.send('Reserve Piranesi at Central')
    pending = await session.until('approval')
    action = pending['run']['interrupt']
    session.gateway.fail_once = True
    await session.control('resume', pending['run'], interrupt_id=action['id'],
                          revision=action['revision'], decisions=[{'type': 'approve'}])
    failed = await session.until('failed')
    await session.control('continue', failed['run'])
    await session.until('completed')
    await session.send('Check Piranesi at West')
    after = await session.snapshot()
    assert [m for m in after['messages'] if m['role'] == 'user'][-1]['can_edit']
    with session.runtime.store.read() as db:
        assert db.execute('SELECT COUNT(*) FROM dangerous_executions').fetchone()[0] == 1


async def test_unexecuted_review_can_be_replaced(session):
    await session.send('Reserve Piranesi at Central')
    before = await session.until('approval')
    assert before['messages'][0]['can_edit']
    assert (await edit(session, before)).status_code == 200
    await session.until('completed')
    assert not session.gateway.receipts
