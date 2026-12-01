"""Bound ingress per ASGI worker; response bodies, including SSE, remain streamed."""

import asyncio
import math
import os
import time
from collections import OrderedDict
from threading import Lock

from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send


def positive(setting: str, fallback: int) -> int:
    value = int(os.environ.get(setting, fallback))
    if value <= 0:
        raise ValueError(f"{setting} must be positive")
    return value


class LimitError(Exception):
    def __init__(self, status: int, message: str, retry_after: int = 0):
        self.status, self.message, self.retry_after = status, message, retry_after


class Admission:
    def __init__(self, rate: int, parallel: int, per_peer: int):
        self.rate, self.parallel, self.per_peer = rate, parallel, per_peer
        self.windows: OrderedDict[str, tuple[float, int]] = OrderedDict()
        self.active: dict[str, int] = {}
        self.total = 0
        self.lock = Lock()

    def acquire(self, peer: str):
        now = time.monotonic()
        with self.lock:
            while self.windows and next(iter(self.windows.values()))[0] <= now:
                self.windows.popitem(last=False)
            expires, count = self.windows.get(peer, (now + 60, 0))
            if count >= self.rate:
                raise LimitError(429, "Too many requests", max(1, math.ceil(expires - now)))
            if peer not in self.windows and len(self.windows) >= 16384:
                raise LimitError(503, "Service busy", 1)
            self.windows[peer] = (expires, count + 1)
            if self.total >= self.parallel:
                raise LimitError(503, "Service busy", 1)
            if self.active.get(peer, 0) >= self.per_peer:
                raise LimitError(429, "Too many simultaneous requests", 1)
            self.active[peer] = self.active.get(peer, 0) + 1
            self.total += 1

    def release(self, peer: str):
        with self.lock:
            self.total -= 1
            remaining = self.active[peer] - 1
            if remaining:
                self.active[peer] = remaining
            else:
                del self.active[peer]


async def read_body(receive: Receive, maximum: int) -> bytes | None:
    body = bytearray()
    async with asyncio.timeout(20):
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return None
            chunk = message.get("body", b"")
            if len(body) + len(chunk) > maximum:
                raise LimitError(413, "Request body too large")
            body.extend(chunk)
            if not message.get("more_body"):
                return bytes(body)


class RequestLimits:
    def __init__(
        self,
        app: ASGIApp,
        *,
        max_body_bytes: int | None = None,
        requests_per_minute: int | None = None,
        max_in_flight: int | None = None,
        oauth_errors: bool = False,
    ):
        self.app = app
        self.maximum = max_body_bytes or positive("TACT_MAX_BODY_BYTES", 1048576)
        self.oauth_errors = oauth_errors
        self.admission = Admission(
            requests_per_minute or positive("TACT_REQUESTS_PER_MINUTE", 1200),
            max_in_flight or positive("TACT_MAX_IN_FLIGHT", 256),
            positive("TACT_MAX_IN_FLIGHT_PER_PEER", 48),
        )

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        peer = (scope.get("client") or ("unknown",))[0]
        try:
            self.admission.acquire(peer)
            try:
                await self.serve(scope, receive, send)
            finally:
                self.admission.release(peer)
        except LimitError as error:
            headers = {"Retry-After": str(error.retry_after)} if error.retry_after else {}
            payload = (
                {
                    "error": "temporarily_unavailable" if error.retry_after else "invalid_request",
                    "error_description": error.message,
                }
                if self.oauth_errors
                else {"detail": error.message}
            )
            await JSONResponse(payload, status_code=error.status, headers=headers)(
                scope, receive, send
            )

    async def serve(self, scope: Scope, receive: Receive, send: Send):
        headers = dict(scope["headers"])
        length = headers.get(b"content-length", b"0")
        if not length.isdigit() or len(length) > 20 or int(length) > self.maximum:
            raise LimitError(413, "Request body too large")
        if (
            scope["method"] in {"GET", "HEAD", "OPTIONS"}
            and int(length) == 0
            and b"transfer-encoding" not in headers
        ):
            return await self.app(scope, receive, send)
        try:
            body = await read_body(receive, self.maximum)
        except TimeoutError as exc:
            raise LimitError(408, "Request body timed out") from exc
        if body is None:
            return
        first = True

        async def replay():
            nonlocal first
            if first:
                first = False
                return {"type": "http.request", "body": body, "more_body": False}
            return await receive()

        await self.app(scope, replay, send)
