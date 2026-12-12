import os
from typing import Protocol

import httpx

from services.gateway.channel import gateway_channel_key
from services.shared.security.endpoints import trusted_endpoint


class ToolFailure(Exception):
    """A recoverable source-system failure safe to report to the user."""


class ToolGateway(Protocol):
    async def call(self, tool: str, args: dict, token: str) -> dict: ...

    async def close(self) -> None: ...


class Gateway:
    def __init__(self, *, transport: httpx.AsyncBaseTransport | None = None):
        origin = trusted_endpoint(os.getenv("TACT_GATEWAY_URL", "http://localhost:8102"))
        self.client = httpx.AsyncClient(
            base_url=origin, timeout=15, trust_env=False, transport=transport
        )

    async def call(self, tool: str, args: dict, token: str) -> dict:
        return await self._request("POST", f"/tools/{tool}", token, dict, json=args)

    async def list_tools(self, token: str) -> list[dict]:
        return await self._request("GET", "/tools", token, list)

    async def list_office_tools(self, token: str) -> list[dict]:
        return await self._request("GET", "/office/tools", token, list)

    async def call_office(self, tool: str, args: dict, token: str) -> dict:
        return await self._request("POST", f"/office/tools/{tool}", token, dict, json=args)

    async def _request(self, method, path, token, expected, **options):
        headers = {"Authorization": f"Bearer {token}", "X-Tact-Service": gateway_channel_key()}
        try:
            response = await self.client.request(method, path, headers=headers, **options)
            response.raise_for_status()
            data = response.json()
            if not isinstance(data, expected):
                raise ToolFailure("Unexpected tool result")
            return data
        except (httpx.HTTPError, ValueError) as exc:
            raise ToolFailure() from exc

    async def close(self):
        await self.client.aclose()
