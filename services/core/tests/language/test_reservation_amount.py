import pytest

from services.core.engine.bookstore.reservations.amount import requested_amount


@pytest.mark.parametrize(("text", "expected"), [
    ("Reserve two copies of Piranesi", 2),
    ("הזמן שני עותקים של פירנזי", 2),
    ("Reserve Piranesi", 1),
    ("Reserve 3 copies", 3),
    ("Reserve -2 copies", None),
    ("Reserve 2.5 copies", None),
    ("Reserve 1,000 copies", None),
    ("Reserve 1000 copies", None),
    ("Reserve 2 or 3 copies", None),
    ("Reserve twenty-one copies", None),
    ("Reserve zero copies", None),
])
def test_amount_in_proposed_write(text, expected):
    assert requested_amount(text) == expected


@pytest.mark.parametrize(("prompt", "expected_outcome"), [
    ("Reserve 2.5 copies of Piranesi", "whole number"),
    ("Reserve 10 copies of Piranesi", "too few copies"),
])
async def test_unfulfillable_amount_never_creates_an_approval(session, prompt, expected_outcome):
    from services.core.tests.conftest import events

    final = events(await session.send(prompt))[-1]["x_tact"]
    assert final["type"] == "final"
    assert expected_outcome in final["payload"]["sections"][0]["content"]
    assert (await session.snapshot())["run"]["status"] == "completed"
