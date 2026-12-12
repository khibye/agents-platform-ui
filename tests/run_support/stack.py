"""Lifecycle of a child integration stack and its private web artifact."""
from __future__ import annotations

import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import time
from urllib.error import URLError
from urllib.request import ProxyHandler, build_opener

from .environment import TestEnvironment

HEALTH = {5173: "/", 5174: "/health", 5180: "/health", 8000: "/health", 8100: "/.well-known/openid-configuration",
          8101: "/health", 8102: "/health"}


class AcceptanceStack:
    def __init__(self, root: Path, environment: TestEnvironment):
        self.root = root
        self.environment = environment
        self.env = environment.variables()

    def run(self, development: bool, arguments: list[str]) -> int:
        self.environment.assert_ports_free()
        command = [sys.executable, "tools/local/stack.py"]
        if not development:
            self._build_web()
            command.append("--built")
        stack = subprocess.Popen(command, cwd=self.root, env=self.env, start_new_session=True)
        try:
            self._wait_ready(stack)
            suite = ["npm", "--prefix", "web", "run", "test:e2e", "--", *arguments]
            return subprocess.run(suite, cwd=self.root, env=self.env).returncode
        finally:
            if stack.poll() is None:
                stack.terminate()
                try:
                    stack.wait(timeout=40)
                except subprocess.TimeoutExpired:
                    os.killpg(stack.pid, signal.SIGKILL)
                    stack.wait()

    def _build_web(self) -> None:
        private_dist = self.environment.data / "web"
        if not self.env.get("TACT_WEB_COVERAGE"):
            self.env["TACT_WEB_BUILD_DIR"] = str(private_dist)
        subprocess.run(["npm", "--prefix", "web", "run", "build"], cwd=self.root, env=self.env, check=True)
        if self.env.get("TACT_WEB_COVERAGE"):
            shutil.copytree(self.root / ".artifacts/frontend-coverage/build", private_dist)
        self.env["TACT_WEB_DIST"] = str(private_dist)

    def _wait_ready(self, process: subprocess.Popen) -> None:
        client = build_opener(ProxyHandler({}))
        pending = {base + self.environment.offset: url for base, url in HEALTH.items()}
        deadline = time.monotonic() + 50
        while pending and process.poll() is None and time.monotonic() < deadline:
            for port, path in list(pending.items()):
                try:
                    with client.open(f"http://localhost:{port}{path}", timeout=.75) as response:
                        if response.status == 200:
                            del pending[port]
                except (URLError, TimeoutError):
                    continue
            if pending:
                time.sleep(.15)
        if pending or process.poll() is not None:
            raise SystemExit(f"Acceptance services failed to become ready. Pending ports: {list(pending)}.")
