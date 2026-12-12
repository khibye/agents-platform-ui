import json
import httpx
import pytest
from services.core.deep.graph.runner import BookstoreGraph
from services.core.deep.model.provider import ZaiChat
from services.core.deep.model.output import InvalidAnswer


class EmptyCatalog:
    async def list_tools(self, token):
        return []


@pytest.mark.parametrize("formatted", ["valid", "repair", "plain", "empty", "write", "forged"])
async def test_plain_followup_has_bounded_formatting_without_store_tools(tmp_path, formatted):
    requests = []
    final = {"sections": [{"order": 1, "content": "Hello again.", "evidences": []}], "unresolved": []}

    def reply(request):
        payload = json.loads(request.content)
        requests.append(payload)
        message = {"role": "assistant", "content": "Hello again."}
        if (len(requests) == 2 and formatted == "valid") or (len(requests) == 3 and formatted == "repair"):
            message = {"role": "assistant", "content": json.dumps(final)}
        if len(requests) == 2 and formatted == "empty":
            message = {"role": "assistant", "content": ""}
        if len(requests) >= 2 and formatted == "forged":
            forged = {**final, "sections": [{**final["sections"][0], "evidences": [{
                "title": "Invented source", "link": "https://bookstore.example/forged", "confidence_score": 0.9,
            }]}]}
            message = {"role": "assistant", "content": json.dumps(forged)}
        if len(requests) == 2 and formatted == "write":
            message = {"role": "assistant", "tool_calls": [{
                "type": "function", "id": "forbidden",
                "function": {"name": "reserve_book", "arguments": "{}"},
            }]}
        return httpx.Response(200, json={
            "id": "r", "object": "chat.completion", "created": 1, "model": "glm-4.7",
            "choices": [{"index": 0, "message": message, "finish_reason": "stop"}],
        })

    async def progress(text):
        pass

    async with httpx.AsyncClient(transport=httpx.MockTransport(reply)) as http:
        model = ZaiChat(api_key="fake", model="glm-4.7", base_url="https://example.invalid/v4",
                        http_async_client=http, use_responses_api=False)
        graph = BookstoreGraph(EmptyCatalog(), tmp_path / "graph.db", lambda: model)
        history = [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello"},
                   {"role": "user", "content": "Again"}]
        if formatted in {"valid", "repair"}:
            assert await graph.run("followup", history, None, "token", "en", progress) == {"result": final}
            assert await graph.run("followup", history, None, "token", "en", progress) == {"result": final}
        else:
            with pytest.raises(InvalidAnswer):
                await graph.run("followup", history, None, "token", "en", progress)
            with pytest.raises(InvalidAnswer):
                await graph.run("followup", history, None, "token", "en", progress)
    assert len(requests) == (2 if formatted == "valid" else 3)
    assert "tools" not in requests[-1] and "tool_choice" not in requests[-1]
    assert requests[-1]["response_format"] == {"type": "json_object"}
    assert requests[-1]["messages"][-1]["role"] == "user"


async def test_existing_plain_terminal_checkpoint_can_be_formatted_on_continue(tmp_path):
    from deepagents import create_deep_agent
    from langchain.agents.structured_output import ToolStrategy
    from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver
    from services.core.api.contracts import Answer
    from services.core.deep.graph.policy import BookstoreOnly

    requests = []
    body = {"sections": [{"order": 1, "content": "Recovered.", "evidences": []}], "unresolved": []}

    def reply(request):
        requests.append(json.loads(request.content))
        message = {"role": "assistant", "content": "Recovered."}
        if len(requests) == 2:
            message = {"role": "assistant", "content": json.dumps(body)}
        return httpx.Response(200, json={
            "id": "r", "object": "chat.completion", "created": 1, "model": "glm-4.7",
            "choices": [{"index": 0, "message": message, "finish_reason": "stop"}],
        })

    async def progress(text):
        pass

    path = tmp_path / "graph.db"
    config = {"configurable": {"thread_id": "old-run"}}
    async with httpx.AsyncClient(transport=httpx.MockTransport(reply)) as http:
        model = ZaiChat(api_key="fake", model="glm-4.7", base_url="https://example.invalid/v4",
                        http_async_client=http, use_responses_api=False)
        async with AsyncSqliteSaver.from_conn_string(path) as saver:
            old_graph = create_deep_agent(model=model, tools=[], checkpointer=saver,
                middleware=[BookstoreOnly([], "en", progress)],
                response_format=ToolStrategy(Answer.model_json_schema()))
            await old_graph.ainvoke({"messages": [{"role": "user", "content": "Hello again"}]}, config)
            from langchain_core.messages import AIMessage
            await old_graph.aupdate_state(config, {"messages": [AIMessage(content="")]})
        graph = BookstoreGraph(EmptyCatalog(), path, lambda: model)
        assert await graph.run("old-run", [], None, "token", "en", progress) == {"result": body}
        assert await graph.run("old-run", [], None, "token", "en", progress) == {"result": body}
    assert len(requests) == 2
    assert all(m.get("content") for m in requests[-1]["messages"] if m["role"] == "assistant")


async def test_second_graph_in_a_saved_conversation_formats_its_own_reply(tmp_path):
    requests = []
    def reply(request):
        requests.append(json.loads(request.content))
        text = "First answer." if len(requests) == 1 else "Follow-up answer."
        message = {"role": "assistant", "content": text}
        body = {"sections": [{"order": 1, "content": text, "evidences": []}], "unresolved": []}
        if len(requests) == 1:
            message["tool_calls"] = [{"type": "function", "id": "first",
                                     "function": {"name": "Answer", "arguments": json.dumps(body)}}]
        elif len(requests) == 3:
            message = {"role": "assistant", "content": json.dumps(body)}
        return httpx.Response(200, json={
            "id": "r", "object": "chat.completion", "created": 1, "model": "glm-4.7",
            "choices": [{"index": 0, "message": message, "finish_reason": "stop"}],
        })

    async def progress(text):
        pass

    async with httpx.AsyncClient(transport=httpx.MockTransport(reply)) as http:
        model = ZaiChat(api_key="fake", model="glm-4.7", base_url="https://example.invalid/v4",
                        http_async_client=http, use_responses_api=False)
        graph = BookstoreGraph(EmptyCatalog(), tmp_path / "graph.db", lambda: model)
        first_history = [{"role": "user", "content": "First question"}]
        first = await graph.run("first", first_history, None, "token", "en", progress)
        second_history = [*first_history, {"role": "assistant", "content":
            first["result"]["sections"][0]["content"]}, {"role": "user", "content": "Follow-up question"}]
        second = await graph.run("second", second_history, None, "token", "en", progress)
    assert second["result"]["sections"][0]["content"] == "Follow-up answer."
    assert [m["content"] for m in requests[1]["messages"] if m["role"] == "user"][-1] == "Follow-up question"
    assert len(requests) == 3
