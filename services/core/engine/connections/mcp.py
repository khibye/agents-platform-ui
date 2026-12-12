"""Connect the local Agent Core fixture to Workspace's authenticated MCP runtime."""

import os
import re
from uuid import UUID

import httpx
from fastapi import HTTPException
from pydantic import TypeAdapter

from services.core.engine.bookstore.gateway import ToolFailure
from services.shared.security.endpoints import trusted_endpoint

OFFICES = TypeAdapter(list[str])
DIRECTORY_PROMPT = re.compile(r"\boffices?\b|משרד", re.IGNORECASE)


def connection_id(value: str) -> bool:
    try:
        return str(UUID(value)) == value
    except ValueError:
        return False


class ConnectedMcp:
    def __init__(self, origin=None, transport=None):
        self.origin = trusted_endpoint(
            origin or os.getenv("TACT_WORKSPACE_INTERNAL_URL", "http://localhost:8101"), origin=True,
        )
        self.transport = transport

    async def request(self, model, token, method, suffix):
        if not connection_id(model):
            raise HTTPException(403, "This agent is unavailable for your account")
        try:
            async with httpx.AsyncClient(
                timeout=10, follow_redirects=False, trust_env=False, transport=self.transport,
            ) as client:
                response = await client.request(
                    method, f"{self.origin}/v1/mcp-connections/{model}/{suffix}",
                    headers={"Authorization": f"Bearer {token}"},
                    **({"json": {}} if method == "POST" else {}),
                )
            return response.status_code, response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(502, "The connection service is unavailable.") from exc

    async def require_chat(self, model, token):
        code, data = await self.request(model, token, "GET", "access")
        if code in (403, 404):
            raise HTTPException(403, "This agent is unavailable for your account")
        if code != 200 or not isinstance(data, dict):
            raise HTTPException(502, "The connection service is unavailable.")
        if data.get("status") == "credentials_required":
            raise HTTPException(428, "Connect your account before using this agent.")
        if data.get("status") != "ready" or data.get("chatAvailable") is not True:
            raise HTTPException(409, "This agent is not ready to chat.")

    async def prepare(self, run, token, progress):
        hebrew = run["locale"] == "he"
        if not DIRECTORY_PROMPT.search(run["prompt"]):
            await self._require_tool_access(run, token)
            content = "אפשר לבקש להציג את רשימת המשרדים." if hebrew else "Ask me to list the offices."
        else:
            await progress(run, "בודק את מדריך המשרדים…" if hebrew else "Checking the office directory…")
            try:
                code, data = await self.request(run["agent"], token, "POST", "tools/list_offices")
                if code != 200:
                    raise ValueError("Office directory call failed")
                offices = OFFICES.validate_python(data["result"])
            except (HTTPException, ValueError, KeyError, TypeError) as exc:
                raise ToolFailure("Office directory unavailable") from exc
            if offices:
                names = ", ".join(offices)
                content = f"מדריך המשרדים כולל את {names}." if hebrew else f"The office directory lists {names}."
            else:
                content = "אין משרדים במדריך." if hebrew else "The directory has no offices."
        return {"result": {"sections": [{"order": 1, "content": content, "evidences": []}], "unresolved": []}}

    async def _require_tool_access(self, run, token):
        try:
            await self.require_chat(run["agent"], token)
        except HTTPException as exc:
            raise ToolFailure("Office directory unavailable") from exc
