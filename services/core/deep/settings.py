"""Read the model credential only in the Core process, when a run starts."""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import dotenv_values
from pydantic import SecretStr
from services.shared.security.endpoints import trusted_endpoint

KEY_FILE = Path(__file__).resolve().parents[1] / ".env"


class MissingModelKey(Exception):
    def __init__(self):
        super().__init__("Set ZAI_API_KEY in services/core/.env, then select Continue.")


@dataclass(frozen=True)
class ModelSettings:
    api_key: SecretStr
    model: str
    base_url: str

    @classmethod
    def load(cls, path: Path = KEY_FILE):
        config = {**dotenv_values(path, interpolate=False), **os.environ}
        key = (config.get("ZAI_API_KEY") or "").strip()
        if not key:
            raise MissingModelKey()
        return cls(
            SecretStr(key),
            config.get("ZAI_MODEL") or "glm-4.7",
            trusted_endpoint(config.get("ZAI_BASE_URL") or "https://api.z.ai/api/paas/v4"),
        )
