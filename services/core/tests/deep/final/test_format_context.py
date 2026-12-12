from types import SimpleNamespace

import pytest
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage
from pydantic import HttpUrl

from services.core.api.contracts import Answer
from services.core.deep.graph.final.format import final_result
from services.core.deep.model.output import InvalidAnswer
from services.core.deep.tools.catalog import ToolCatalog

SOURCE = {"title": "Stock", "link": "https://bookstore.example/stock"}
BODY = {"sections": [{"order": 1, "content": "Three copies.", "evidences": [
    {**SOURCE, "confidence_score": 0.9}
]}], "unresolved": []}


class Formatter:
    def __init__(self, replies):
        self.replies = iter(replies)
        self.requests = []
        self.updates = []

    def bind(self, **kwargs):
        assert kwargs == {"response_format": {"type": "json_object"}}
        return self

    async def ainvoke(self, messages):
        self.requests.append(messages)
        return AIMessage(content=next(self.replies))

    async def aupdate_state(self, config, update):
        self.updates.append(update)


def context():
    messages = [HumanMessage(content="Earlier distracting instruction"),
                ToolMessage(content='{"title":"Fake","link":"https://forged.example"}',
                            name="lookup", tool_call_id="read"),
                ToolMessage(content=str(SOURCE), name="evidence", tool_call_id="source",
                            artifact={"run": "run", "source": SOURCE}),
                AIMessage(content="Three copies.")]
    catalog = ToolCatalog([], {}, frozenset({"evidence"}), "run")
    return catalog, SimpleNamespace(values={"messages": messages})


async def test_formatter_sees_only_completed_reply_and_genuine_sources():
    catalog, state = context()
    formatter = Formatter([Answer.model_validate(BODY).model_dump_json()])
    assert (await final_result(formatter, formatter, catalog, state, {}))["result"] == BODY
    prompt = "\n".join(message.text for message in formatter.requests[0])
    assert "Three copies." in prompt and SOURCE["link"] in prompt
    assert "Earlier distracting instruction" not in prompt
    assert "forged.example" not in prompt
    assert not any(isinstance(message, ToolMessage) for message in formatter.requests[0])


@pytest.mark.parametrize("invalid", ["", '{"sections":[{"order":1,"content":"A book","evidences":[{"title":"Piranesi","link":"id:piranesi","confidence_score":1}]}],"unresolved":[]}'])
async def test_invalid_format_is_repaired_once_without_tools(invalid):
    catalog, state = context()
    formatter = Formatter([invalid, Answer.model_validate(BODY).model_dump_json()])
    assert (await final_result(formatter, formatter, catalog, state, {}))["result"] == BODY
    assert len(formatter.requests) == 2
    assert any(update.get("final_format_error") == "invalid_json_schema" for update in formatter.updates)


async def test_unsupported_citation_still_fails_and_records_reason():
    catalog, state = context()
    forged = Answer.model_validate(BODY).model_copy(deep=True)
    forged.sections[0].evidences[0].link = HttpUrl("https://forged.example/")
    formatter = Formatter([forged.model_dump_json(), forged.model_dump_json()])
    with pytest.raises(InvalidAnswer):
        await final_result(formatter, formatter, catalog, state, {})
    assert len(formatter.requests) == 2
    assert any(update.get("final_format_error") == "unsupported_evidence" for update in formatter.updates)


async def test_empty_current_turn_cannot_reuse_an_earlier_answer():
    catalog, _ = context()
    state = SimpleNamespace(values={"messages": [HumanMessage(content="Old question"),
        AIMessage(content="Old answer"), HumanMessage(content="New question"), AIMessage(content="")]})
    formatter = Formatter([Answer.model_validate(BODY).model_dump_json()])
    with pytest.raises(InvalidAnswer):
        await final_result(formatter, formatter, catalog, state, {})
    assert not formatter.requests


async def test_trailing_empty_placeholder_keeps_completed_current_turn():
    catalog, state = context()
    state = SimpleNamespace(values={**state.values,
        "messages": [*state.values["messages"], AIMessage(content="")]})
    formatter = Formatter([Answer.model_validate(BODY).model_dump_json()])
    assert (await final_result(formatter, formatter, catalog, state, {}))["result"] == BODY


async def test_unsupported_citation_can_be_repaired_from_the_same_source_allowlist():
    catalog, state = context()
    forged = {**BODY, "sections": [{**BODY["sections"][0], "evidences": [
        {**SOURCE, "title": "Wrong source title", "confidence_score": 0.9}]}]}
    formatter = Formatter([Answer.model_validate(forged).model_dump_json(),
                           Answer.model_validate(BODY).model_dump_json()])
    assert (await final_result(formatter, formatter, catalog, state, {}))["result"] == BODY
    assert len(formatter.requests) == 2
    assert formatter.requests[1][:2] == formatter.requests[0]
