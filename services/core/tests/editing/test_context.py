from services.core.api.contracts import Completion, Control, MessageEdit
from services.core.deep.runtime.adapter import DeepRuntime
from services.core.deep.runtime.history import operation_note
from services.core.store.commands.controls import control
from services.core.store.database import Database, dump, new_id
from services.core.store.editing.commands import edit
from services.core.store.editing.safety import dangerous_call, execution_scope
from services.core.store.runs.lifecycle import event, start
from services.core.store.threads.snapshot import Threads
from services.shared.auth import Principal


async def test_edit_after_receipt_only_turn_preserves_completed_write_context(tmp_path):
    store = Database(tmp_path / 'core.sqlite')

    class Graph:
        calls = []

        async def call(self, name, args, token):
            return {'status': 'insufficient_stock'}

        async def run(self, key, messages, resume, token, locale, progress):
            self.calls.append((key, messages))
            return {'result': {'sections': [{'order': 1, 'content': 'Checked.', 'evidences': []}],
                               'unresolved': []}}

        async def close(self):
            pass

    graph = Graph()
    runtime = DeepRuntime(store, graph)
    user = Principal('alice', 'Alice', 'alice', 'private-token', frozenset())
    with store.write() as db:
        rid = start(db, 'alice', Completion(model='bookstore', thread_id='chat', stream=True,
                    messages=[{'role': 'user', 'content': 'Reserve Piranesi'}]))
        run = dict(Threads.current(db, 'alice', 'chat'))
    scope = execution_scope.set((store, run))
    try:
        await dangerous_call('reserve_book', graph, {'request_id': 'operation'}, 'private-token')
    finally:
        execution_scope.reset(scope)
    with store.write() as db:
        event(db, rid, 'tool_decision', {'tool': 'reserve_book', 'outcome': 'approved'})
        db.execute('UPDATE runs SET state=? WHERE id=?',
                   (dump({'engine': 'deep', 'stage': 'reported', 'decision': 'approved'}), rid))
        control(db, 'alice', 'chat', Control(action='steer', run_id=rid, request_id=new_id(),
                                            text='Check North'))
        before = Threads.snapshot(db, 'alice', 'chat')
        target = before['messages'][-1]
        assert before['messages'][-2]['content'] == ''
        assert target['can_edit']
        replacement = edit(db, 'alice', 'chat', target['id'], MessageEdit(request_id=new_id(),
            text='Check West', expected_revision=before['revision'], run_id=rid,
            expected_run_version=before['run']['version']))
    runtime.schedule(replacement, user)
    await next(iter(runtime.tasks.values()))
    history = graph.calls[0][1]
    assert history[0]['content'] == 'Reserve Piranesi'
    assert history[-1]['content'] == 'Check West'
    notes = [m['content'] for m in history if 'Server operation history' in m['content']]
    assert len(notes) == 1 and 'reserve_book' in notes[0]
    assert 'not necessarily a successful change' in notes[0]
    assert 'Do not repeat' in notes[0]
    assert all('private-token' not in m['content'] for m in history)
    await runtime.close()


def test_legacy_and_uncertain_notes_do_not_claim_confirmed_execution():
    for receipt in ({'id': 'legacy-2', 'tool': 'reserve_book', 'status': 'completed'},
                    {'id': 'current-attempt', 'tool': 'reserve_book', 'status': 'uncertain'}):
        note = operation_note(receipt)
        assert 'may already have executed' in note['content']
        assert 'was already invoked and returned' not in note['content']
        assert 'not necessarily a successful change' in note['content']


def test_internal_receipt_after_latest_user_is_never_completed_answer_prose():
    import pytest
    from langchain_core.messages import convert_to_messages, convert_to_openai_messages
    from services.core.deep.graph.final.format import formatting_messages
    from services.core.deep.model.output import InvalidAnswer
    from services.core.deep.tools.catalog import ToolCatalog
    note = operation_note({'id': 'current', 'status': 'completed', 'tool': 'reserve_book'})
    messages = convert_to_messages([
        {'role': 'user', 'content': 'Earlier question'},
        {'role': 'assistant', 'content': 'Earlier answer'},
        {'role': 'user', 'content': 'Latest question'},
        note,
        {'role': 'assistant', 'content': ''},
    ])
    catalog = ToolCatalog([], {}, frozenset(), 'new-run')
    with pytest.raises(InvalidAnswer, match='no completed answer'):
        formatting_messages(catalog, {'messages': messages})
    wire = convert_to_openai_messages(messages)
    assert wire[-2]['role'] == 'system'
    assert 'Server operation history' in wire[-2]['content']
