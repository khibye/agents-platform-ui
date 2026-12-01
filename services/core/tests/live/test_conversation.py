"""The normal SSE endpoint resumes a checkpointed graph and calls the real MCP tools."""

import pytest

from services.core.tests.conftest import events
from services.core.tests.decisions.test_approval import decision


@pytest.mark.parametrize("review,remaining", [("approve", 2), ("reject", 4)])
async def test_decision_resumes_graph_and_reads_real_sources(harness, review, remaining):
    async with harness.open() as first:
        chunks = events(await first.send("Reserve one copy of Piranesi at Central."))
        assert chunks[-1]["x_tact"]["type"] == "interrupt"
        proposal = chunks[-1]["x_tact"]["payload"]
        run = (await first.snapshot())["run"]
        action = proposal["action_requests"][0]
        assert action["name"] == "reserve_book"
        assert "request_id" not in action["args"]
        assert harness.available == 4
        if review == "approve":
            edit = {**action["args"], "quantity": 2}
            revised = await first.control(
                "resume",
                run,
                **decision(proposal, "edit", edited_action={"name": action["name"], "args": edit}),
            )
            revised.raise_for_status()
            proposal = revised.json()["run"]["interrupt"]
            assert harness.available == 4

    async with harness.open() as restored:
        assert (await restored.snapshot())["run"]["interrupt"] == proposal
        response = await restored.control("resume", run, **decision(proposal, review))
        response.raise_for_status()
        finished = await restored.until("completed")
        assert finished["run"]["id"] == run["id"]
        sections = finished["messages"][-1]["result"]["sections"]
        assert sections[0]["evidences"][0]["link"] == harness.source_link
        assert harness.available == remaining
        assert harness.calls == (
            ["reserve_book", "inventory_evidence"]
            if review == "approve"
            else ["inventory_evidence"]
        )
        stream = await restored.http.get("/v1/threads/thread/events", params={"run_id": run["id"]})
        kinds = [entry["x_tact"]["type"] for entry in events(stream)]
        assert kinds.count("final") == 1
        assert kinds.index("interrupt") < kinds.index("tool_decision") < kinds.index("final")
        assert response.json()["run"]["receipts"] == finished["messages"][-1]["receipts"]
        receipt = finished["messages"][-1]["receipts"][0]
        review_index = kinds.index("tool_decision")
        assert receipt["at"] == kinds[:review_index].count("progress")
        assert kinds[review_index + 1 :].count("progress") > 0
        assert receipt["tool"] == "reserve_book"
        assert receipt["outcome"] == ("approved" if review == "approve" else "rejected")


async def test_final_cannot_substitute_a_different_source_page(harness):
    async with harness.open() as core:
        records = events(await core.send("invent a source"))
        assert records[-1]["x_tact"]["type"] == "failed"
        assert harness.calls == ["inventory_evidence"]
        assert "final" not in [record["x_tact"]["type"] for record in records]
        snapshot = await core.snapshot()
        assert [message["role"] for message in snapshot["messages"]] == ["user"]
