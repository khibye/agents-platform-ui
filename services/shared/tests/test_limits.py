import asyncio

import pytest
from starlette.applications import Starlette
from starlette.responses import JSONResponse, StreamingResponse
from starlette.routing import Route
from starlette.testclient import TestClient

from services.shared.limits import RequestLimits


async def echo(request):
    return JSONResponse({"length": len(await request.body())})


async def stream(_):
    async def body():
        yield "data: hello\n\n"

    return StreamingResponse(body(), media_type="text/event-stream")


def fixture(**kwargs):
    app = Starlette(routes=[Route("/body", echo, methods=["POST"]), Route("/events", stream)])
    return TestClient(RequestLimits(app, **kwargs))


def test_length_guard_handles_chunked_http():
    with fixture(max_body_bytes=4) as client:
        assert client.post("/body", content=b"abcd").json() == {"length": 4}
        assert client.post("/body", content=b"abcde").status_code == 413
        assert client.post("/body", content=iter([b"abc", b"def"])).status_code == 413
        assert (
            client.post(
                "/body", content=b"ab", headers={"Transfer-Encoding": "chunked"}
            ).status_code
            == 200
        )


def test_rate_limit_returns_retry_after():
    with fixture(requests_per_minute=2) as client:
        assert client.get("/events").text == "data: hello\n\n"
        assert client.get("/events").status_code == 200
        response = client.get("/events", headers={"x-forwarded-for": "untrusted"})
        assert response.status_code == 429
        assert int(response.headers["Retry-After"]) > 0


@pytest.mark.asyncio
async def test_concurrent_stream_slots_released_on_end():
    started, release = asyncio.Event(), asyncio.Event()

    async def hold(_scope, _receive, _send):
        started.set()
        await release.wait()

    app = RequestLimits(hold, max_in_flight=1)
    scope = {"type": "http", "client": ("127.0.0.1", 1), "headers": [], "method": "GET"}

    async def ignored():
        return {"type": "http.request", "body": b"", "more_body": False}

    output = []

    async def send(message):
        output.append(message)

    task = asyncio.create_task(app(scope, ignored, send))
    await started.wait()
    await app(scope, ignored, send)
    assert output[0]["status"] == 503
    release.set()
    await task
    await app(scope, ignored, send)
    assert len(output) == 2
