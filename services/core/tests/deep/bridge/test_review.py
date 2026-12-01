import pytest
from fastapi import HTTPException
from services.core.api.contracts import Decision
from services.core.deep.runtime.review import apply_review


def proposal():
    actions = [{"name": "reserve_book", "args": {"quantity": n}} for n in (1, 2)]
    rules = [{"action_name": "reserve_book", "allowed_decisions": ["edit", "approve", "reject"]}]
    return {"id": "graph-pause", "revision": 1, "action_requests": actions, "review_configs": rules}


def test_edit_requires_review_before_resuming_the_graph():
    state = {"engine": "deep", "interrupt": proposal()}
    edited = Decision(type="edit", edited_action={"name": "reserve_book", "args": {"quantity": 3}})
    staged = apply_review(state, [edited, Decision(type="reject")])
    assert "resume" not in staged
    assert staged["interrupt"]["revision"] == 2
    resumed = apply_review(staged, [Decision(type="approve"), Decision(type="reject")])
    assert resumed["resume"]["graph-pause"]["decisions"] == [
        edited.model_dump(exclude_none=True),
        {"type": "reject"},
    ]
    assert "decision" not in resumed


def test_mismatched_action_count_or_name_is_refused():
    state = {"engine": "deep", "interrupt": proposal()}
    with pytest.raises(HTTPException):
        apply_review(state, [Decision(type="approve")])
    with pytest.raises(HTTPException):
        apply_review(
            state,
            [
                Decision(type="reject"),
                Decision(type="edit", edited_action={"name": "different", "args": {}}),
            ],
        )
