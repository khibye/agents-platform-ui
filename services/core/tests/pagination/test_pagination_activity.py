from services.core.store.database import Database
from services.core.store.runs.lifecycle import add_message, begin, event
from services.core.store.threads.pagination.pages import page


def test_partial_steered_run_keeps_matching_activity_and_receipts(tmp_path):
    store = Database(tmp_path / 'core.sqlite')
    with store.write() as db:
        db.execute("INSERT INTO threads(owner,id,title,agent,created_at,last_message_at) VALUES('alice','thread','Steered chat','bookstore',1,1)")
        rid = begin(db, 'alice', 'thread', 'Question 0', 'en')
        run = {'id': rid, 'owner': 'alice', 'thread_id': 'thread'}
        for index in range(30):
            if index:
                add_message(db, run, 'user', f'Question {index}')
                event(db, rid, 'steered', {})
            event(db, rid, 'progress', {'text': f'Progress {index}'})
            event(db, rid, 'tool_decision', {'tool': f'tool_{index}', 'outcome': 'rejected'})
            add_message(db, run, 'assistant', f'Answer {index}')
        db.execute("UPDATE runs SET status='completed' WHERE id=?", (rid,))
        latest = page(db, 'alice', 'thread', limit=7)
        assert latest['messages'][0]['role'] == 'assistant'
        for message in latest['messages']:
            if message['role'] == 'assistant':
                number = message['content'].split()[-1]
                assert message['progress'] == [f'Progress {number}']
                assert message['receipts'][0]['tool'] == f'tool_{number}'
