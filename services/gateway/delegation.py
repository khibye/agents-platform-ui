import os

import httpx
from fastapi import HTTPException

from services.shared.security.endpoints import trusted_endpoint

from services.shared.auth import issuer_url, service_gateway_secret


async def delegated_token(bearer: str, resource="bookstore") -> str:
    endpoint = trusted_endpoint(os.environ.get("TACT_TOKEN_ENDPOINT", issuer_url() + "/token"))
    form = {
        "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
        "requested_token_use": "on_behalf_of",
        "resource": resource,
        "assertion": bearer,
        "client_id": "tact-gateway",
        "client_secret": service_gateway_secret(),
    }
    try:
        async with httpx.AsyncClient(timeout=5, trust_env=False) as client:
            response = await client.post(endpoint, data=form)
        if response.status_code in (400, 401, 403):
            raise HTTPException(403, "Delegated MCP access was denied.")
        response.raise_for_status()
        return response.json()["access_token"]
    except (httpx.HTTPError, ValueError, KeyError) as exc:
        raise HTTPException(502, "Unable to obtain a downstream access token.") from exc
