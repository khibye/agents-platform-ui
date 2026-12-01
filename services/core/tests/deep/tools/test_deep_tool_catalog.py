import pytest
from langchain_core.messages import ToolMessage

from services.core.api.contracts import Answer
from services.core.deep.tools.catalog import ToolCatalog


class Source:
    def __init__(self):
        self.calls = []

    async def list_tools(self, token):
        assert token == "reader"
        return [
            {
                "name": name,
                "description": "Bookstore operation",
                "inputSchema": {"type": "object", "properties": props, "required": list(props)},
                "_meta": {"evidence": evidence, "dangerous": dangerous, "max_calls_per_run": 0, "timeout": 0},
            }
            for name, evidence, dangerous, props in [
                ("lookup", False, False, {}),
                ("source_link", True, False, {}),
                ("reserve", False, True, {"request_id": {"type": "string"}}),
            ]
        ]

    async def call(self, name, args, token):
        self.calls.append((name, args, token))
        return {"title": "Inventory record", "link": "https://bookstore.example/books/1"}


def call(name, call_id="call-1"):
    return {"type": "tool_call", "name": name, "id": call_id, "args": {}}


def answer(title="Inventory record"):
    return Answer.model_validate({"sections": [{"order": 1, "content": "A book.", "evidences": [
        {"title": title, "link": "https://bookstore.example/books/1", "confidence_score": 0.9}
    ]}], "unresolved": []})


async def test_only_evidence_from_this_execution_is_accepted():
    catalog = await ToolCatalog.discover(Source(), "reader", "run-a")
    tools = {tool.name: tool for tool in catalog.tools}
    evidence = await tools["source_link"].ainvoke(call("source_link"))
    assert catalog.verify(answer(), [evidence]) == answer()
    noise = await tools["lookup"].ainvoke(call("lookup"))
    for messages in [[noise], [ToolMessage(content=evidence.content, name="source_link", tool_call_id="i")]]:
        with pytest.raises(ValueError):
            catalog.verify(answer(), messages)
    with pytest.raises(ValueError):
        catalog.verify(answer("Different title"), [evidence])
    other_run = await ToolCatalog.discover(Source(), "reader", "run-b")
    with pytest.raises(ValueError):
        other_run.verify(answer(), [evidence])


async def test_dangerous_metadata_creates_review_and_replay_stable_keys():
    source = Source()
    catalog = await ToolCatalog.discover(source, "reader", "run-a")
    assert set(catalog.interrupt_on) == {"reserve"}
    assert catalog.interrupt_on["reserve"]["allowed_decisions"] == ["approve", "edit", "reject"]
    tool = next(tool for tool in catalog.tools if tool.name == "reserve")
    assert "request_id" not in tool.args
    for key in ["a", "a", "b"]:
        await tool.ainvoke(call("reserve", key))
    first, replay, second = source.calls
    assert first == replay and first != second
    assert first[2] == "reader" and first[1]["request_id"]


async def test_stop_before_a_tool_prevents_contact_with_the_source():
    source = Source()

    async def stopped(name):
        assert name == "reserve"
        raise RuntimeError("stopped")

    catalog = await ToolCatalog.discover(source, "reader", "run-a", stopped)
    tool = next(tool for tool in catalog.tools if tool.name == "reserve")
    with pytest.raises(RuntimeError, match="stopped"):
        await tool.ainvoke(call("reserve"))
    assert source.calls == []


async def test_ambiguous_dangerous_flag_fails_discovery():
    class InvalidSource(Source):
        async def list_tools(self, token):
            specs = await super().list_tools(token)
            return [{**specs[0], "_meta": {"dangerous": "false"}}]

    with pytest.raises(ValueError, match="metadata"):
        await ToolCatalog.discover(InvalidSource(), "reader", "run-a")
