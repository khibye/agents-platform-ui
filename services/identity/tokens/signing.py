import hashlib
import json
import os
import secrets
import time

import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

from services.identity.protocol.config import Client
from services.shared.auth import issuer_url
from services.shared.local_secrets import data_dir, private_material


def generate_pem() -> bytes:
    return rsa.generate_private_key(public_exponent=65537, key_size=2048).private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()
    )


class TokenSigner:
    ttl = 600

    def __init__(self):
        pem = private_material(data_dir() / "identity" / "signing.pem", generate_pem)
        self.key = serialization.load_pem_private_key(pem, password=None)
        self.public = self.key.public_key()
        jwk = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(self.public))
        self.kid = hashlib.sha256(jwk["n"].encode()).hexdigest()[:24]
        self.jwk = dict(jwk, kid=self.kid, use="sig", alg="RS256")

    def issue(self, client: Client, kind: str, subject: str, **extra) -> str:
        now = int(time.time())
        upn = os.getenv("TACT_MOCK_UPN", "charlie")
        claims = dict(
            iss=issuer_url(),
            aud=client.client_id if kind == "id" else client.audience,
            sub=subject,
            upn=upn,
            name=os.getenv("TACT_MOCK_NAME", "Charlie"),
            iat=now,
            nbf=now,
            exp=now + self.ttl,
            jti=secrets.token_urlsafe(18),
            **extra,
        )
        return jwt.encode(claims, self.key, algorithm="RS256", headers={"kid": self.kid})

    def access(self, client: Client, subject: str, **extra) -> str:
        return self.issue(client, "access", subject, scope=client.permission, **extra)


def mock_subject() -> str:
    upn = os.getenv("TACT_MOCK_UPN", "charlie")
    return "org:" + hashlib.sha256(upn.casefold().encode()).hexdigest()[:32]
