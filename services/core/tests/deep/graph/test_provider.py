import json

import httpx

from services.core.api.contracts import Answer
from services.core.deep.graph.runner import BookstoreGraph
from services.core.deep.model.provider import ZaiChat


class EmptyCatalog:
    async def list_tools(self, token):
        return []


async def test_openai_compatible_request_and_reopening_completed_checkpoint(tmp_path):
    seen = []
    body = {"sections": [{"order": 1, "content": "Which book?", "evidences": []}], "unresolved": []}

    def reply(request):
        payload = json.loads(request.content)
        seen.append(payload)
        call = {"type": "function", "id": "final1",
                "function": {"name": "Answer", "arguments": json.dumps(body)}}
        return httpx.Response(200, json={
            "id": "response1", "object": "chat.completion", "created": 1, "model": "glm-4.7",
            "choices": [{"index": 0, "message": {"role": "assistant", "tool_calls": [call]},
                         "finish_reason": "tool_calls"}],
        })

    async def progress(text):
        pass

    async with httpx.AsyncClient(transport=httpx.MockTransport(reply)) as http:
        model = ZaiChat(api_key="test", model="glm-4.7", base_url="https://example.invalid/v4",
                        http_async_client=http, use_responses_api=False)
        graph = BookstoreGraph(EmptyCatalog(), tmp_path / "graph.db", lambda: model)
        messages = [{"role": "user", "content": "Hello!"}]
        assert await graph.run("scope", messages, None, "ephemeral", "en", progress) == {"result": body}
        assert await graph.run("scope", messages, None, "ephemeral", "en", progress) == {"result": body}

    assert len(seen) == 1
    assert seen[0]["tool_choice"] == "auto"
    assert [tool["function"]["name"] for tool in seen[0]["tools"]] == [Answer.__name__]


def test_flash_uses_supported_thinking_settings(monkeypatch):
    from services.core.deep.model.provider import zai_model
    monkeypatch.setenv("ZAI_API_KEY", "test-key")
    monkeypatch.setenv("ZAI_MODEL", "glm-5.3-flash")
    assert zai_model().extra_body.get("thinking", {}).get("type") != "disabled"
