"""Short-lived opaque sessions for the single-process mock source application."""

import base64
import hashlib
import secrets
from dataclasses import dataclass
from threading import Lock

from cachetools import TTLCache


@dataclass(frozen=True)
class PendingLogin:
    state: str
    verifier: str
    destination: str

    @property
    def challenge(self):
        digest = hashlib.sha256(self.verifier.encode()).digest()
        return base64.urlsafe_b64encode(digest).rstrip(b"=").decode()


class BrowserSessions:
    def __init__(self):
        self.logins = TTLCache(maxsize=2048, ttl=300)
        self.tokens = TTLCache(maxsize=2048, ttl=1800)
        self.lock = Lock()

    def begin(self, destination):
        login = PendingLogin(
            secrets.token_urlsafe(32), secrets.token_urlsafe(48), destination
        )
        binding = secrets.token_urlsafe(32)
        with self.lock:
            self.logins[binding] = login
        return binding, login

    def redeem(self, binding, state):
        with self.lock:
            candidate = self.logins.get(binding)
            if candidate and secrets.compare_digest(candidate.state, state):
                return self.logins.pop(binding)
        return None

    def create(self, token):
        session = secrets.token_urlsafe(32)
        with self.lock:
            self.tokens[session] = token
        return session

    def lookup(self, key):
        with self.lock:
            return self.tokens.get(key)
