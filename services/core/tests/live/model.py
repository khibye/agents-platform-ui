"""Script the provider's HTTP responses while exercising the real OpenAI-compatible client."""

import json

import httpx
from langchain_openai import ChatOpenAI


def next_tool(messages):
    outputs = [msg for msg in messages if msg["role"] == "tool"]
    forged = any(msg["role"] == "user" and msg["content"] == "invent a source" for msg in messages)
    if not outputs and not forged:
        return "reserve_book", {"book_id": "piranesi", "branch_id": "central", "quantity": 1}
    if not outputs or outputs[-1]["tool_call_id"] != "evidence-call":
        return "inventory_evidence", {"book_id": "piranesi", "branch_id": "central"}
    source = json.loads(outputs[-1]["content"])
    if forged:
        source = {**source, "link": "http://localhost:5174/inventory/west/piranesi"}
    return "Answer", {
        "sections": [
            {
                "order": 1,
                "content": "Here is the branch stock record.",
                "evidences": [{**source, "confidence_score": 0.95}],
            }
        ],
        "unresolved": [],
    }


def completion(request):
    assert request.url.path == "/v4/chat/completions"
    payload = json.loads(request.content)
    name, args = next_tool(payload["messages"])
    assert name in {tool["function"]["name"] for tool in payload["tools"]}
    call_id = "evidence-call" if name == "inventory_evidence" else name + "-call"
    call = {
        "id": call_id,
        "type": "function",
        "function": {"name": name, "arguments": json.dumps(args)},
    }
    common = {"id": "test-completion", "created": 1, "model": payload["model"]}
    if payload.get("stream"):
        delta = {"role": "assistant", "tool_calls": [{**call, "index": 0}]}
        chunk = {
            **common,
            "object": "chat.completion.chunk",
            "choices": [{"index": 0, "delta": delta, "finish_reason": "tool_calls"}],
        }
        return httpx.Response(
            200,
            text=f"data: {json.dumps(chunk)}\n\ndata: [DONE]\n\n",
            headers={"Content-Type": "text/event-stream"},
        )
    message = {"role": "assistant", "content": None, "tool_calls": [call]}
    return httpx.Response(
        200,
        json={
            **common,
            "object": "chat.completion",
            "choices": [{"index": 0, "message": message, "finish_reason": "tool_calls"}],
        },
    )


def review_model(client):
    return ChatOpenAI(
        model="glm-4.7",
        base_url="http://test-provider/v4",
        api_key="unused-local-fixture",
        http_async_client=client,
        max_retries=0,
    )
