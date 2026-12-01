import os

import httpx
from fastapi import HTTPException

from ..settings import origin


async def read(path: str, token: str):
    """Fetch source data through the same authenticated API used by the MCP."""
    try:
        async with httpx.AsyncClient(
            base_url=os.getenv("TACT_BOOKSTORE_API_URL", origin()),
            timeout=5,
            trust_env=False,
        ) as client:
            response = await client.get(
                "/api" + path, headers={"Authorization": "Bearer " + token}
            )
        if response.status_code in (401, 403, 404):
            raise HTTPException(
                response.status_code, "This source record is unavailable."
            )
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(502, "The bookstore API is unavailable.") from exc
