import asyncio

import pytest

from services.core.tests.decisions.test_approval import decision, pending


@pytest.mark.parametrize("choice", ["approve", "reject"])
async def test_tool_decision_resumes_work_before_final(session, choice):
    run, proposal = await pending(session)
    entered, release = asyncio.Event(), asyncio.Event()
    call = session.gateway.call

    async def hold_inventory(name, args, token):
        if name == "get_inventory":
            entered.set()
            await release.wait()
        return await call(name, args, token)

    session.gateway.call = hold_inventory
    (await session.control("resume", run, **decision(proposal, choice))).raise_for_status()
    try:
        await asyncio.wait_for(entered.wait(), 1)
        active = await session.snapshot()
        assert active["run"]["id"] == run["id"]
        assert active["run"]["status"] == "running"
        assert "Checking current stock after the tool decision." in active["run"]["progress"]
        assert [m["role"] for m in active["messages"]] == ["user"]
    finally:
        release.set()
    final = (await session.until("completed"))["messages"][-1]
    sections = final["result"]["sections"]
    assert len(sections) >= 3
    assert [s["order"] for s in sections] == list(range(1, len(sections) + 1))
    assert sections[1]["evidences"]
    assert len(session.gateway.receipts) == (choice == "approve")
    assert (await session.send("Which branch has it?")).is_success


async def test_failed_followup_read_can_be_continued_without_replaying_the_write(session):
    run, proposal = await pending(session)
    call = session.gateway.call

    async def failed_read(name, args, token):
        if name == "get_inventory":
            raise OSError("temporary read failure")
        return await call(name, args, token)

    session.gateway.call = failed_read
    await session.control("resume", run, **decision(proposal, "approve"))
    await session.until("failed")
    session.gateway.call = call
    await session.control("continue", run)
    final = (await session.until("completed"))["messages"][-1]
    assert final["decision"] == "approved"
    assert len([c for c in session.gateway.calls if c[0] == "reserve_book"]) == 1


@pytest.mark.parametrize("choice", ["approve", "reject"])
async def test_bookstore_continues_its_part_and_reports_external_remainder(session, choice):
    await session.send("Reserve Piranesi at Central and email the receipt")
    active = await session.snapshot()
    run = active["run"]
    assert run["status"] == "approval"
    await session.control("resume", run, **decision(run["interrupt"], choice))
    answer = (await session.until("completed"))["messages"][-1]["result"]
    assert len(answer["sections"]) >= 3
    assert len(answer["unresolved"]) == 1
    assert "email" in answer["unresolved"][0]["point"].lower()
    assert all("email" not in c[0] for c in session.gateway.calls)
