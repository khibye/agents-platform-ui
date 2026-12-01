import asyncio

from services.core.tests.decisions.test_approval import decision, pending


async def test_rejection_survives_stop_and_new_prompt_before_the_worker_runs(session):
    run, proposal = await pending(session)
    schedule = session.runtime.schedule
    session.runtime.schedule = lambda *_args: None
    try:
        (await session.control("resume", run, **decision(proposal, "reject"))).raise_for_status()
        (await session.control("stop", run)).raise_for_status()
    finally:
        session.runtime.schedule = schedule
    (await session.send("List books")).raise_for_status()
    snapshot = await session.snapshot()
    rejected = [m for m in snapshot["messages"] if m["decision"] == "rejected"]
    assert len(rejected) == 1 and "Piranesi" in rejected[0]["content"]
    assert not session.gateway.receipts


async def test_approval_with_different_arguments_never_executes_the_original_operation(session):
    run, proposal = await pending(session)
    action = proposal["action_requests"][0]
    changed = {"name": action["name"], "args": {**action["args"], "quantity": 1}}
    bad = decision(proposal, "approve", edited_action=changed)
    assert (await session.control("resume", run, **bad)).status_code == 422
    assert (await session.snapshot())["run"]["status"] == "approval"
    assert not session.gateway.receipts


async def test_two_different_decisions_from_the_same_revision_have_one_winner(session):
    run, proposal = await pending(session)
    outcomes = await asyncio.gather(
        session.control("resume", run, **decision(proposal, "approve")),
        session.control("resume", run, **decision(proposal, "reject")),
    )
    assert sorted(r.status_code for r in outcomes) == [200, 409]
    result = await session.until("completed")
    assert len(session.gateway.receipts) == (result["messages"][-1]["decision"] == "approved")
