from contextlib import asynccontextmanager

import httpx
import pytest
from fastmcp import Client

from services.bookstore.api.routes.catalog import user
from services.bookstore.api.app import api
from services.bookstore.mcp.app import create_server
from services.bookstore.settings import bookstore
from services.core.app import create_app
from services.core.deep.graph.runner import BookstoreGraph
from services.core.deep.runtime.adapter import DeepRuntime
from services.core.store.database import Database
from services.core.tests.conftest import Session
from services.shared.auth import Principal

from services.core.tests.live.model import completion, review_model


def reader():
    return Principal("alice", "alice", "Alice", "demo-user-token", frozenset({"workspace"}))


class Gateway:
    def __init__(self, client, calls):
        self.client, self.calls = client, calls

    async def list_tools(self, token):
        assert token == reader().token
        return [
            item.model_dump(by_alias=True, exclude_none=True)
            for item in await self.client.list_tools()
        ]

    async def call(self, name, args, token):
        assert token == reader().token
        self.calls.append(name)
        return (await self.client.call_tool(name, args)).structured_content

    async def close(self):
        pass


class Harness:
    def __init__(self, directory):
        self.directory = directory
        self.calls = []
        self.source_link = "http://localhost:5174/inventory/central/piranesi"

    @property
    def available(self):
        return bookstore().inventory("piranesi", "central")["available"]

    @asynccontextmanager
    async def open(self):
        store_api = api()
        store_api.dependency_overrides[user] = reader
        transport = httpx.ASGITransport(app=store_api)
        server = create_server(httpx.AsyncClient(transport=transport, base_url="http://store"))
        async with (
            Client(server) as client,
            httpx.AsyncClient(transport=httpx.MockTransport(completion)) as provider,
        ):
            gateway = Gateway(client, self.calls)
            graph = BookstoreGraph(
                gateway,
                self.directory / "graph.sqlite",
                model_factory=lambda: review_model(provider),
            )
            runtime = DeepRuntime(Database(self.directory / "core.sqlite"), graph)
            app = create_app(runtime, reader)
            async with app.router.lifespan_context(app):
                async with httpx.AsyncClient(
                    transport=httpx.ASGITransport(app=app), base_url="http://core"
                ) as http:
                    yield Session(http, runtime, gateway)


@pytest.fixture
def harness(tmp_path, monkeypatch):
    monkeypatch.setenv("TACT_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("TACT_BOOKSTORE_ORIGIN", "http://localhost:5174")
    bookstore.cache_clear()
    yield Harness(tmp_path)
    bookstore.cache_clear()
