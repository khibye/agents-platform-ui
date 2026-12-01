import asyncio

from .test_approval import decision, pending


async def test_stop_before_dispatch_can_be_steered_without_a_write(session):
    run, proposal = await pending(session)
    session.runtime.step = 0.2
    await session.control("resume", run, **decision(proposal, "approve"))
    response = await session.control("stop", run)
    assert response.json()["run"]["status"] == "stopped"
    (await session.control("steer", run, text="Check North branch instead")).raise_for_status()
    result = await session.until("completed")
    assert not session.gateway.receipts
    assert "North" in result["messages"][-1]["content"]


async def test_inflight_stop_waits_for_proof_and_steer_preserves_receipt(session):
    run, proposal = await pending(session)
    entered, release = asyncio.Event(), asyncio.Event()
    call = session.gateway.call

    async def held(name, args, token):
        if name == "reserve_book":
            entered.set()
            await release.wait()
        return await call(name, args, token)

    session.gateway.call = held
    await session.control("resume", run, **decision(proposal, "approve"))
    await asyncio.wait_for(entered.wait(), 1)
    response = await session.control("stop", run)
    assert response.json()["run"]["stop_requested"]
    release.set()
    await session.until("stopped")
    (await session.control("steer", run, text="Reserve one copy of Piranesi")).raise_for_status()
    second = (await session.until("approval"))["run"]["interrupt"]
    await session.control("resume", run, **decision(second, "approve"))
    done = await session.until("completed")
    assert len(session.gateway.receipts) == 2
    assert [m["decision"] for m in done["messages"] if m["role"] == "assistant"] == [
        "approved",
        "approved",
    ]
