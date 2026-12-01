"""Pre-receipt databases retain the reviewed tool and resume boundary in their event log."""

import pytest
from services.core.store.database import Database, dump
from services.core.store.runs.lifecycle import add_message, begin, event
from services.core.store.threads.snapshot import Threads


def interrupt(*names):
    return "interrupt", {"action_requests": [{"name": name} for name in names]}


def history(tmp_path, review_events):
    store = Database(tmp_path / "core.sqlite")
    with store.write() as db:
        db.execute(
            "INSERT INTO threads(owner,id,title,agent,created_at,last_message_at) "
            "VALUES('owner','thread','Test','bookstore',0,0)"
        )
        run_id = begin(db, "owner", "thread", "request", "en")
        for kind, payload in [("progress", {"text": "lookup"}), *review_events]:
            event(db, run_id, kind, payload)
        event(db, run_id, "progress", {"text": "follow-up"})
        run = Threads.current(db, "owner", "thread")
        add_message(db, run, "assistant", "final", decision="rejected")
        db.execute(
            "UPDATE runs SET status='completed',state=? WHERE id=?",
            (dump({"decision": "rejected"}), run_id),
        )
    with store.read() as db:
        return Threads.snapshot(db, "owner", "thread")


def test_recover_edited_single_tool_at_its_resumed_review(tmp_path):
    snapshot = history(
        tmp_path,
        [
            interrupt("reserve_book"),
            interrupt("reserve_book"),
            ("started", {}),
        ],
    )
    expected = [{"at": 1, "tool": "reserve_book", "outcome": "rejected"}]
    assert snapshot["messages"][-1]["receipts"] == expected
    assert snapshot["run"]["receipts"] == expected


@pytest.mark.parametrize(
    "events",
    [
        [interrupt("reserve_book")],
        [interrupt("reserve_book", "cancel_hold"), ("started", {})],
        [interrupt("reserve_book"), ("started", {}), interrupt("cancel_hold"), ("started", {})],
        [("stopped", {}), ("started", {})],
    ],
)
def test_ambiguous_or_missing_review_keeps_only_the_saved_outcome(tmp_path, events):
    snapshot = history(tmp_path, events)
    assert snapshot["messages"][-1]["decision"] == "rejected"
    assert snapshot["messages"][-1]["receipts"] == []
