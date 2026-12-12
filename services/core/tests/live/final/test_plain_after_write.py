import json

import httpx

from services.core.tests.decisions.test_approval import decision
from services.core.tests.live.model import next_tool


async def test_formatting_after_approved_write_keeps_evidence_and_never_repeats_tools(harness, monkeypatch):
    namespace = harness.open.__func__.__wrapped__.__globals__
    original = namespace["completion"]
    formats = []
    completed_answer = None

    def plain_completion(request):
        nonlocal completed_answer
        payload = json.loads(request.content)
        if payload.get("response_format"):
            answer = completed_answer
        else:
            name, answer = next_tool(payload["messages"])
            if name != "Answer":
                return original(request)
            completed_answer = answer
        content = "Here is the branch stock record."
        if payload.get("response_format"):
            assert "tools" not in payload
            formats.append(payload)
            content = json.dumps(answer)
        return httpx.Response(200, json={
            "id": "r", "object": "chat.completion", "created": 1, "model": "glm-4.7",
            "choices": [{"index": 0, "message": {"role": "assistant", "content": content},
                         "finish_reason": "stop"}],
        })

    monkeypatch.setitem(namespace, "completion", plain_completion)
    async with harness.open() as core:
        await core.send("Reserve one copy of Piranesi at Central.")
        snapshot = await core.snapshot()
        run = snapshot["run"]
        proposal = run["interrupt"]
        (await core.control("resume", run, **decision(proposal, "approve"))).raise_for_status()
        done = await core.until("completed")
        assert done["messages"][-1]["result"]["sections"][0]["evidences"][0]["link"] == harness.source_link
        assert harness.available == 3
        assert harness.calls == ["reserve_book", "inventory_evidence"]
        assert len(formats) == 1
