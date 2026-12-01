from services.core.tests.conftest import events


async def pending(session):
    event = events(await session.send("Reserve 2 copies of Piranesi at Central"))[-1]["x_tact"]
    assert event["type"] == "interrupt"
    snapshot = await session.snapshot()
    assert snapshot["run"]["status"] == "approval"
    return snapshot["run"], event["payload"]


def decision(proposal, kind, **extra):
    return {
        "interrupt_id": proposal["id"],
        "revision": proposal["revision"],
        "decisions": [{"type": kind, **extra}],
    }


async def test_edit_waits_for_new_approval_then_executes_once(session):
    run, p = await pending(session)
    assert (await session.queue("add", text="cannot")).status_code == 409
    assert (await session.send("cannot send")).status_code == 409
    assert (await session.control("steer", run, text="cannot steer")).status_code == 409
    action = p["action_requests"][0]
    edited = {"name": action["name"], "args": {**action["args"], "quantity": 3}}
    changed = await session.control("resume", run, **decision(p, "edit", edited_action=edited))
    changed.raise_for_status()
    new = changed.json()["run"]["interrupt"]
    assert new["revision"] == p["revision"] + 1
    assert not session.gateway.receipts
    assert (await session.control("resume", run, **decision(p, "approve"))).status_code == 409
    for _ in range(2):
        (
            await session.control("resume", run, request_id="once", **decision(new, "approve"))
        ).raise_for_status()
    completed = await session.until("completed")
    assert completed["messages"][-1]["decision"] == "approved"
    assert "3 × Piranesi" in completed["messages"][-1]["content"]
    assert len(session.gateway.receipts) == 1


async def test_reject_and_invalid_edit(session):
    run, p = await pending(session)
    bad = {**p["action_requests"][0]["args"], "book_id": "another"}
    assert (
        await session.control(
            "resume",
            run,
            **decision(p, "edit", edited_action={"name": "reserve_book", "args": bad}),
        )
    ).status_code == 422
    response = await session.control("resume", run, **decision(p, "reject"))
    response.raise_for_status()
    resumed = response.json()["run"]
    receipt = {"at": len(run["progress"]), "tool": "reserve_book", "outcome": "rejected"}
    assert resumed["receipts"] == [receipt]
    message = (await session.until("completed"))["messages"][-1]
    assert message["receipts"] == [receipt]
    assert len(message["progress"]) > receipt["at"]
    assert message["decision"] == "rejected"
    assert (
        message["result"]["sections"][0]["content"]
        == "Rejected the reservation of 2 × Piranesi at Central branch for alice."
    )
    assert not session.gateway.receipts


async def test_reconcile_after_lost_write_response(session):
    run, p = await pending(session)
    session.gateway.fail_once = True
    (await session.control("resume", run, **decision(p, "approve"))).raise_for_status()
    await session.until("failed")
    assert len(session.gateway.receipts) == 1
    assert (await session.send("another prompt")).status_code == 409
    (await session.control("continue", run)).raise_for_status()
    assert (await session.until("completed"))["messages"][-1]["decision"] == "approved"
    assert len(session.gateway.receipts) == 1
