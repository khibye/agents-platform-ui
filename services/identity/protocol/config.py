import os
from dataclasses import dataclass

from services.shared.security.endpoints import trusted_endpoint

from services.shared.auth import issuer_url


@dataclass(frozen=True)
class Client:
    client_id: str
    origin: str
    audience: str
    permission: str

    @property
    def callback(self) -> str:
        return f"{self.origin}/auth/callback"


def clients() -> dict[str, Client]:
    return {
        item.client_id: item
        for item in (
            Client(
                "tact-web",
                trusted_endpoint(os.getenv("TACT_WEB_ORIGIN", "http://localhost:5173"), origin=True),
                "tact-platform",
                "workspace",
            ),
            Client(
                "bookstore-web",
                trusted_endpoint(os.getenv("TACT_BOOKSTORE_ORIGIN", "http://localhost:5174"), origin=True),
                "bookstore",
                "bookstore",
            ),
        )
    }


def discovery() -> dict:
    issuer = issuer_url()
    return {
        "issuer": issuer,
        "authorization_endpoint": f"{issuer}/authorize",
        "token_endpoint": f"{issuer}/token",
        "jwks_uri": f"{issuer}/jwks",
        "end_session_endpoint": f"{issuer}/logout",
        "response_types_supported": ["code"],
        "subject_types_supported": ["public"],
        "id_token_signing_alg_values_supported": ["RS256"],
        "code_challenge_methods_supported": ["S256"],
        "scopes_supported": ["openid", "profile", "offline_access", "workspace", "bookstore"],
        "token_endpoint_auth_methods_supported": ["none", "client_secret_post"],
        "grant_types_supported": [
            "authorization_code",
            "refresh_token",
            "urn:ietf:params:oauth:grant-type:jwt-bearer",
        ],
    }
