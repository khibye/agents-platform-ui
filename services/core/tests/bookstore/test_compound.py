import pytest
from services.core.tests.conftest import events


@pytest.mark.parametrize(
    "prompt",
    [
        "Check 2 copies of Piranesi at North and reserve 1 copy of Piranesi at Central",
        "Reserve 1 copy of Piranesi at Central and check 2 copies at North",
    ],
)
async def test_read_arguments_never_change_the_proposed_write(session, prompt):
    last = events(await session.send(prompt))[-1]["x_tact"]
    assert last["type"] == "interrupt"
    assert last["payload"]["action_requests"][0]["args"] == {
        "quantity": 1,
        "branch_id": "central",
        "book_id": "piranesi",
    }


@pytest.mark.parametrize(
    "prompt",
    [
        "Reserve Piranesi at North and reserve Piranesi at Central",
        "Reserve Piranesi at North or Central",
        "Reserve Piranesi at Central and check Invisible Cities at North",
        "Check Invisible Cities at North and reserve Piranesi at Central",
    ],
)
async def test_ambiguous_or_unsupported_compound_write_requests_clarify(
    session, prompt, monkeypatch
):
    original = session.gateway.call

    async def with_catalog(name, args, token):
        response = await original(name, args, token)
        if name == "search_books":
            second = {
                "id": "invisible-cities",
                "title": "Invisible Cities",
                "author": "Italo Calvino",
                "edition": "Paperback",
            }
            return {"books": [*response["books"], second]}
        return response

    monkeypatch.setattr(session.gateway, "call", with_catalog)
    last = events(await session.send(prompt))[-1]["x_tact"]
    assert last["type"] == "final"
    assert "one title" in last["payload"]["sections"][0]["content"]
    assert not session.gateway.receipts


@pytest.mark.parametrize(
    "prompt",
    [
        "Check Piranesi at Central and don't reserve it at North",
        "Don't reserve Piranesi at Central, just check it at North",
        "בדוק את פירנזי בסניף המרכזי ואל תזמין עותק",
    ],
)
async def test_negative_write_request_does_not_trigger_an_approval(session, prompt):
    last = events(await session.send(prompt))[-1]["x_tact"]
    assert last["type"] == "final"
    assert not session.gateway.receipts


async def test_followup_uses_the_decided_branch_in_a_mixed_request(session):
    from services.core.tests.decisions.test_approval import decision

    await session.send("Reserve Piranesi at West and check Piranesi at North")
    run = (await session.snapshot())["run"]
    (
        await session.control("resume", run, **decision(run["interrupt"], "reject"))
    ).raise_for_status()
    await session.until("completed")
    final = events(await session.send("How many are left?"))[-1]["x_tact"]["payload"]
    assert "West branch" in final["sections"][0]["content"]


@pytest.mark.parametrize(
    "prompt",
    [
        "Reserve Dune at Central",
        "Reserve Piranesi at East",
        "Reserve Piranesi then don't reserve it",
        "Check my reservation for Piranesi",
    ],
)
async def test_unsupported_target_or_nonwrite_intent_does_not_inherit_a_previous_write(
    session, prompt
):
    await session.send("Check Piranesi at North")
    last = events(await session.send(prompt))[-1]["x_tact"]
    assert last["type"] == "final"
    assert not session.gateway.receipts


@pytest.mark.parametrize("extra", ["list the catalog", "check Dune at North"])
async def test_mixed_lookup_outside_the_selected_title_needs_clarification(session, extra):
    last = events(await session.send(f"Reserve Piranesi at Central and {extra}"))[-1]["x_tact"]
    assert last["type"] == "final"
    assert "one title" in last["payload"]["sections"][0]["content"]


async def test_explicit_there_reference_is_resolved_from_the_preceding_lookup(session):
    last = events(await session.send("Check Piranesi at North and reserve it there"))[-1]["x_tact"]
    args = last["payload"]["action_requests"][0]["args"]
    assert args["branch_id"] == "north"


async def test_reserve_it_uses_the_current_title_and_branch_before_older_history(session):
    await session.send("Check Piranesi at West")
    last = events(await session.send("Check Piranesi at North and reserve it"))[-1]["x_tact"]
    assert last["payload"]["action_requests"][0]["args"]["branch_id"] == "north"
