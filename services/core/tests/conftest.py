import asyncio
import json

import httpx
import pytest
from fastapi import Header

from services.core.app import create_app
from services.core.engine.runtime import Runtime
from services.core.store.database import Database, new_id
from services.shared.auth import Principal


class Source:
    def __init__(self):
        self.calls = []
        self.receipts = {}
        self.fail_once = False

    book = {
        "id": "piranesi",
        "title": "Piranesi",
        "author": "Susanna Clarke",
        "edition": "Hardcover",
    }

    async def close(self):
        pass

    async def call(self, name, args, token):
        self.calls.append((name, args, token))
        if name == "search_books":
            return {"books": [self.book]}
        if name == "get_book":
            return {
                **self.book,
                "branches": [
                    {"id": branch, "name": branch.title()}
                    for branch in ("central", "north", "west")
                ],
            }
        if name == "get_inventory":
            return {"available": 4, "branch_name": args["branch_id"].title()}
        if name == "inventory_evidence":
            path = f"/inventory/{args['branch_id']}/{args['book_id']}"
            return {"title": "Stock record", "link": f"http://localhost:5174{path}"}
        if name == "book_evidence":
            return {
                "title": "Catalog record",
                "link": f"http://localhost:5174/books/{args['book_id']}",
            }
        if name.endswith("_evidence"):
            return {"title": "Verified record", "link": "http://localhost:5174/evidence/record"}
        if name == "reserve_book":
            data = self.receipts.setdefault(
                args["request_id"],
                {
                    "id": "reservation",
                    "book_id": args["book_id"],
                    "branch_id": args["branch_id"],
                    "status": "reserved",
                    "quantity": args["quantity"],
                    "title": "Piranesi",
                    "branch_name": "Central",
                },
            )
            if self.fail_once:
                self.fail_once = False
                raise ConnectionError("simulated loss after write")
            return data
        raise AssertionError(name)


class Session:
    def __init__(self, http, runtime, gateway):
        self.http = http
        self.runtime = runtime
        self.gateway = gateway

    async def send(self, prompt="Check Piranesi at Central", **kwargs):
        return await self.http.post(
            "/v1/chat/completions",
            json={
                "thread_id": "thread",
                "request_id": new_id(),
                "model": "bookstore",
                "stream": True,
                "messages": [{"role": "user", "content": prompt}],
                **kwargs,
            },
        )

    async def snapshot(self):
        r = await self.http.get("/v1/threads/thread")
        r.raise_for_status()
        return r.json()

    async def control(self, action, run, **kwargs):
        return await self.http.post(
            "/v1/threads/thread/control",
            json={"action": action, "run_id": run["id"], "request_id": new_id(), **kwargs},
        )

    async def queue(self, action, **kwargs):
        current = await self.snapshot()
        return await self.http.post(
            "/v1/threads/thread/queue",
            json={
                "action": action,
                "revision": current["queue_revision"],
                "request_id": new_id(),
                **kwargs,
            },
        )

    async def until(self, status):
        async with asyncio.timeout(4):
            while True:
                r = await self.http.get("/v1/threads/thread")
                if r.status_code == 200 and r.json()["run"]["status"] == status:
                    return r.json()
                await asyncio.sleep(0.005)


@pytest.fixture
async def session(tmp_path):
    gateway = Source()
    runtime = Runtime(Database(tmp_path / "core.sqlite"), gateway, step=0.01, chunk=0.001)

    def auth(x_user: str = Header(default="alice")):
        return Principal(x_user, x_user, x_user, "exact-" + x_user, frozenset({"workspace"}))

    app = create_app(runtime, auth)
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://test"
    ) as client:
        yield Session(client, runtime, gateway)
    await runtime.close()


def events(response):
    response.raise_for_status()
    assert response.text.rstrip().endswith("data: [DONE]")
    return [
        json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: {")
    ]
