import os
import secrets

from services.shared.local_secrets import data_dir, private_material


def gateway_channel_key() -> str:
    return (
        os.environ.get("TACT_CORE_GATEWAY_KEY")
        or private_material(
            data_dir() / "core-gateway.secret",
            lambda: secrets.token_urlsafe(48).encode(),
        ).decode()
    )
