import pytest

from services.core.tests.conftest import events
from services.core.tests.decisions.test_approval import decision


@pytest.mark.parametrize("transition", ["steer", "new"])
async def test_rejection_before_the_next_token_survives_a_new_prompt(harness, transition):
    async with harness.open() as client:
        stream = events(await client.send("Reserve Piranesi."))
        proposal = stream[-1]["x_tact"]["payload"]
        run = (await client.snapshot())["run"]
        schedule = client.runtime.schedule
        client.runtime.schedule = lambda *_args: None
        response = await client.control("resume", run, **decision(proposal, "reject"))
        response.raise_for_status()
        expected = response.json()["run"]["receipts"]
        if transition == "steer":
            (await client.control("steer", run, text="Another request")).raise_for_status()
            client.runtime.schedule = schedule
        else:
            (await client.control("stop", run)).raise_for_status()
            client.runtime.schedule = schedule
            (await client.send("Another request")).raise_for_status()

    async with harness.open() as restored:
        chat = await restored.snapshot()
        previous = chat["messages"][1]
        assert (previous["role"], previous["content"]) == ("assistant", "")
        assert previous["receipts"] == expected
        assert chat["messages"][2]["role"] == "user"
        assert chat["run"]["receipts"] == []
        context = restored.runtime.inputs({"owner": "alice", "thread_id": "thread"})
        assert not any(m["role"] == "assistant" and not m["content"] for m in context)
