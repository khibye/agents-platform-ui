"""Independent service origins and private storage for browser acceptance runs."""
from __future__ import annotations

import os
import socket
from dataclasses import dataclass
from pathlib import Path

PORTS = (5173, 5174, 5180, 8000, 8100, 8101, 8102, 8103)


@dataclass(frozen=True)
class TestEnvironment:
    data: Path
    offset: int
    endpoints: dict[str, str]

    @staticmethod
    def validate_offset(offset: int) -> None:
        if not 0 < offset <= 65535 - max(PORTS):
            raise ValueError("Choose a positive offset within the TCP port range.")
        if set(port + offset for port in PORTS).intersection(PORTS):
            raise ValueError("Test range overlaps the live workspace ports.")

    def assert_ports_free(self) -> None:
        for base in PORTS:
            port = base + self.offset
            try:
                connection = socket.create_connection(("localhost", port), timeout=.2)
            except (ConnectionRefusedError, TimeoutError):
                continue
            connection.close()
            raise SystemExit(f"Port {port} is occupied. Select another range with --port-offset.")

    def variables(self) -> dict[str, str]:
        # Preserve tooling, overriding all service locations and datastore configuration.
        result = {key: value for key, value in os.environ.items() if not key.startswith(("TACT_", "VITE_", "ZAI_"))}
        if os.getenv("TACT_WEB_COVERAGE") == "1":
            result["TACT_WEB_COVERAGE"] = "1"
        if chromium := os.getenv("TACT_CHROMIUM"):
            result["TACT_CHROMIUM"] = chromium
        return {
            **result, **self.endpoints,
            "TACT_DATA_DIR": str(self.data),
            "TACT_PORT_OFFSET": str(self.offset),
            "TACT_CORE_ENGINE": "fixture",
            "TACT_STEP_SECONDS": ".8",
            "TACT_E2E_OUTPUT_DIR": str(Path(".artifacts") / "e2e" / str(self.offset)),
        }
