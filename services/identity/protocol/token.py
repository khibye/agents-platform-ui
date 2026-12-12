import re
import secrets

import jwt
from fastapi import APIRouter, HTTPException, Request

from services.identity.protocol.authorization import error
from services.identity.protocol.config import Client, clients
from services.shared.auth import decode_principal, service_gateway_secret

router = APIRouter()
OBO_GRANT = "urn:ietf:params:oauth:grant-type:jwt-bearer"


def delegated(data, signer):
    if data.get("client_id") != "tact-gateway" or not secrets.compare_digest(
        data.get("client_secret", "").encode(), service_gateway_secret().encode()
    ):
        return error("invalid_client", 401)
    audiences = {
        "bookstore": clients()["bookstore-web"],
        "office-directory": Client("office-mcp", "", "office-directory", "office-directory"),
    }
    target = audiences.get(data.get("resource"))
    if data.get("requested_token_use") != "on_behalf_of" or target is None:
        return error("invalid_target")
    try:
        subject = decode_principal(
            data.get("assertion", ""), signer.public, "tact-platform", "workspace"
        ).subject
    except (jwt.InvalidTokenError, HTTPException):
        return error("invalid_grant")
    return dict(
        token_type="Bearer",
        access_token=signer.access(target, subject, act={"sub": "tact-gateway"}),
        expires_in=signer.ttl,
        scope=target.permission,
    )


@router.post("/token")
async def issue(request: Request):
    if request.headers.get("content-type", "").split(";")[0] != "application/x-www-form-urlencoded":
        return error("invalid_request")
    data = await request.form()
    signer = request.app.state.signer
    grant_type = data.get("grant_type")
    if grant_type == OBO_GRANT:
        return delegated(data, signer)
    client = clients().get(data.get("client_id"))
    if not client:
        return error("invalid_client")
    if grant_type == "authorization_code":
        verifier = data.get("code_verifier", "")
        if data.get("redirect_uri") != client.callback or not re.fullmatch(
            r"[A-Za-z0-9_.~-]{43,128}", verifier
        ):
            return error("invalid_grant")
        redeemed = request.app.state.grants.redeem(
            data.get("code", ""), client.client_id, "code", verifier
        )
    elif grant_type == "refresh_token":
        redeemed = request.app.state.grants.redeem(
            data.get("refresh_token", ""), client.client_id, "refresh"
        )
    else:
        return error("unsupported_grant_type")
    if redeemed is None:
        return error("invalid_grant")
    subject, scope, nonce, sid, refresh = redeemed
    result = dict(
        token_type="Bearer",
        scope=scope,
        expires_in=signer.ttl,
        access_token=signer.access(client, subject),
        id_token=signer.issue(
            client, "id", subject, sid=sid, **({"nonce": nonce} if nonce else {})
        ),
    )
    return result | ({"refresh_token": refresh} if refresh else {})
