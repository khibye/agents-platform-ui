import pytest
from langchain.agents.middleware.types import ModelRequest
from langchain_core.tools import tool
from types import SimpleNamespace

from services.core.deep.graph.policy import BookstoreOnly


@tool
def task() -> str:
    """Delegate a task."""
    return "unexpected"


@tool
def stock() -> str:
    """Read stock."""
    return "3"


async def test_model_only_sees_discovered_tools_and_scoped_prompt():
    progress = []
    async def publish(message):
        progress.append(message)
    async def inspect(request):
        return request
    boundary = BookstoreOnly([stock], "he", publish)
    request = ModelRequest(model=None, messages=[], tools=[task, stock])
    filtered = await boundary.awrap_model_call(request, inspect)
    assert filtered.tools == [stock]
    assert "Hebrew" in filtered.system_message.text
    assert progress


async def test_invented_builtin_call_cannot_execute():
    async def unexpected(*args):
        pytest.fail("unapproved builtin tool reached executor")
    boundary = BookstoreOnly([stock], "en", unexpected)
    request = SimpleNamespace(tool_call={"name": "task", "id": "call1"})
    denied = await boundary.awrap_tool_call(request, unexpected)
    assert denied.status == "error"
