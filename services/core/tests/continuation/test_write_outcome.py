from services.core.tests.decisions.test_approval import decision, pending


async def test_definite_stock_conflict_finishes_read_only_followup_without_a_receipt(session):
    run, proposal = await pending(session)
    call = session.gateway.call

    async def sold_out(name, args, token):
        if name == "reserve_book":
            return {"status": "insufficient_stock"}
        if name == "get_inventory" and args["branch_id"] == "central":
            return {"available": 0, "branch_name": "Central"}
        return await call(name, args, token)

    session.gateway.call = sold_out
    await session.control("resume", run, **decision(proposal, "approve"))
    final = (await session.until("completed"))["messages"][-1]
    sections = final["result"]["sections"]
    assert sections[0]["content"].startswith("No copies were reserved.")
    assert "0 copies" in sections[1]["content"]
    assert not any(c[0] == "reservation_evidence" for c in session.gateway.calls)
    assert final["decision"] == "approved" and not session.gateway.receipts


async def test_malformed_write_acknowledgement_can_be_reconciled(session):
    run, proposal = await pending(session)
    call = session.gateway.call
    attempts = []

    async def lost_fields(name, args, token):
        result = await call(name, args, token)
        if name == "reserve_book":
            attempts.append(args["request_id"])
            if len(attempts) == 1:
                return {"status": "unexpected"}
        return result

    session.gateway.call = lost_fields
    await session.control("resume", run, **decision(proposal, "approve"))
    await session.until("failed")
    await session.control("continue", run)
    final = (await session.until("completed"))["messages"][-1]
    assert final["result"]["sections"][0]["evidences"]
    assert attempts == [proposal["operation_id"]] * 2
    assert len(session.gateway.receipts) == 1
