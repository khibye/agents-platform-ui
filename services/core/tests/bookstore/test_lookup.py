import pytest
from services.core.tests.conftest import events


@pytest.mark.parametrize("locale", ["en", "he"])
async def test_stock_catalog_and_other_branches_have_their_own_sources(session, locale):
    response = events(await session.send("Check Piranesi at Central", locale=locale))
    report = response[-1]["x_tact"]["payload"]
    assert [row["order"] for row in report["sections"]] == [1, 2, 3]
    stock, details, alternatives = report["sections"]
    assert "Central" in stock["content"]
    assert "Susanna Clarke" in details["content"] and "Hardcover" in details["content"]
    assert "North" in alternatives["content"] and "West" in alternatives["content"]
    assert [
        link["link"].split("5174")[-1]
        for section in report["sections"]
        for link in section["evidences"]
    ] == [
        "/inventory/central/piranesi",
        "/books/piranesi",
        "/inventory/north/piranesi",
        "/inventory/west/piranesi",
    ]


async def test_separate_email_request_does_not_swallow_the_lookup(session):
    response = events(await session.send("Check Piranesi at Central and email me the result"))
    result = response[-1]["x_tact"]["payload"]
    assert len(result["sections"]) == 3
    assert result["unresolved"][0]["point"] == "email me the result"


async def test_separate_email_request_does_not_swallow_approval(session):
    response = events(await session.send("Reserve 2 copies of Piranesi and email the receipt"))
    assert response[-1]["x_tact"]["type"] == "interrupt"
    assert response[-1]["x_tact"]["payload"]["action_requests"][0]["args"]["quantity"] == 2


async def test_unlisted_branch_remains_distinct_from_zero_inventory(session, monkeypatch):
    source_call = session.gateway.call

    async def only_north(name, args, token):
        record = await source_call(name, args, token)
        if name == "get_book":
            return {**record, "branches": [{"id": "north", "name": "North"}]}
        if name == "get_inventory":
            assert args["branch_id"] == "north"
            return {**record, "available": 0}
        return record

    monkeypatch.setattr(session.gateway, "call", only_north)
    final = events(await session.send("Reserve Piranesi at Central"))[-1]["x_tact"]
    assert final["type"] == "final"
    current, _, other = final["payload"]["sections"]
    assert "no inventory listing" in current["content"]
    assert current["evidences"][0]["link"].endswith("/books/piranesi")
    assert "North: 0 copies" in other["content"]
    assert other["evidences"][0]["link"].endswith("/inventory/north/piranesi")


@pytest.mark.parametrize("followup", ["How many are left?", "כמה נשארו?"])
async def test_followup_after_reservation_reuses_title_without_requesting_another_write(
    session, followup
):
    from services.core.tests.decisions.test_approval import decision, pending

    run, proposal = await pending(session)
    (await session.control("resume", run, **decision(proposal, "reject"))).raise_for_status()
    await session.until("completed")
    response = events(await session.send(followup))[-1]["x_tact"]
    assert response["type"] == "final"
    assert "Piranesi" in response["payload"]["sections"][0]["content"]
    assert not session.gateway.receipts
