"""Stable browser-facing connection and credential contracts."""

import base64
import binascii
import re
from hashlib import sha256
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator, model_validator

from services.shared.security.endpoints import trusted_endpoint

HeaderKey = Annotated[str, Field(min_length=1, max_length=64)]
HeaderValues = Annotated[dict[HeaderKey, SecretStr], Field(min_length=1, max_length=8)]
Label = Annotated[str, Field(min_length=1, max_length=80)]

_HEADER = re.compile(r"[!#$%&'*+.^_`|~0-9a-zA-Z-]+\Z")
_RESERVED = {
    "accept", "accept-encoding", "connection", "content-encoding", "content-length", "content-type",
    "cookie", "expect", "forwarded", "host", "keep-alive", "last-event-id", "origin",
    "proxy-authenticate", "proxy-authorization", "referer", "set-cookie", "te", "trailer",
    "transfer-encoding", "upgrade", "user-agent",
}
_RESERVED_PREFIXES = ("mcp-", "x-forwarded-", "x-litellm-", "x-mcp-", "x-tact-")


class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class PersonalHeader(Contract):
    name: HeaderKey
    label: Label
    instructions: Annotated[str, Field(min_length=1, max_length=500)]
    format: Literal["raw", "bearer"] = "raw"

    @field_validator("name")
    @classmethod
    def valid_name(cls, name: str) -> str:
        key = name.casefold()
        if not _HEADER.fullmatch(name) or key in _RESERVED or key.startswith(_RESERVED_PREFIXES):
            raise ValueError("Use a valid upstream authentication header name.")
        return name


class Authentication(Contract):
    mode: Literal["organizational_sso", "personal_headers"]
    headers: Annotated[tuple[PersonalHeader, ...], Field(max_length=8)] = ()

    @model_validator(mode="after")
    def permitted_headers(self):
        keys = {item.name.lower() for item in self.headers}
        if len(keys) != len(self.headers) or bool(keys) != (self.mode == "personal_headers"):
            raise ValueError("Personal credentials require a unique set of authentication headers.")
        return self

    def request_headers(self, values: HeaderValues) -> dict[str, str]:
        normalized = {
            name.lower(): value.get_secret_value().strip() for name, value in values.items()
        }
        required = {item.name.lower() for item in self.headers}
        if len(normalized) != len(values) or normalized.keys() != required:
            raise ValueError("Complete the required credentials.")
        result = {}
        for item in self.headers:
            value = normalized[item.name.lower()]
            if not value or len(value) > 8192 or any(not 32 <= ord(char) < 127 for char in value):
                raise ValueError("Enter valid credential values.")
            if item.format == "bearer":
                value = value[7:] if value.lower().startswith("bearer ") else value
                if not value or any(char.isspace() for char in value):
                    raise ValueError("Enter a valid bearer token.")
                value = f"Bearer {value}"
            result[item.name] = value
        return result


class Destination(Contract):
    endpoint: Annotated[str, Field(min_length=1, max_length=2048)]
    authentication: Authentication

    @field_validator("endpoint")
    @classmethod
    def permitted_endpoint(cls, endpoint: str) -> str:
        return trusted_endpoint(endpoint)


class ConnectionCheck(Destination):
    credentials: HeaderValues | None = Field(default=None, repr=False)


class Admin(Contract):
    type: Literal["address", "group", "user"]
    value: Annotated[str, Field(min_length=1, max_length=320)]


class ToolPolicy(Contract):
    access: Literal["allow", "approval", "disabled"]
    evidence: bool = False
    timeout: Annotated[int, Field(ge=1, le=120)] = 5
    max_calls_per_run: Annotated[int, Field(ge=1, le=100)] = 8
    approvalOnEnable: bool | None = None


class ConnectionDefinition(Destination):
    name: Label
    image: Annotated[str, Field(max_length=160000)] | None = None
    admins: Annotated[tuple[Admin, ...], Field(max_length=50)] = ()
    policies: Annotated[dict[str, ToolPolicy], Field(max_length=256)] = Field(default_factory=dict)

    @field_validator("image")
    @classmethod
    def valid_image(cls, image: str | None) -> str | None:
        if not image:
            return None
        prefix, sep, content = image.partition(",")
        try:
            allowed = ("data:image/png;base64", "data:image/jpeg;base64", "data:image/webp;base64")
            if not sep or prefix not in allowed or not base64.b64decode(content, validate=True):
                raise ValueError("Use a supported logo image.")
        except binascii.Error:
            raise ValueError("Use a supported logo image.") from None
        return image

    def binding(self) -> str:
        headers = sorted((item.name.lower(), item.format) for item in self.authentication.headers)
        return sha256(repr((self.endpoint, self.authentication.mode, headers)).encode()).hexdigest()


class Credentials(Contract):
    values: HeaderValues = Field(repr=False)
