"""Run browser acceptance tests on dedicated ports and a fresh database."""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import signal
import sys
import tempfile

from run_support.environment import TestEnvironment
from run_support.stack import AcceptanceStack

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.local.ports import origins  # noqa: E402


def run() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--built", action="store_true", help="Test the production build (default)")
    mode.add_argument("--dev", action="store_true", help="Test the development server")
    parser.add_argument("--port-offset", type=int, default=int(os.getenv("TACT_E2E_PORT_OFFSET", "1000")),
                        help="Positive offset from live service ports (default 1000)")
    options, extra = parser.parse_known_args()
    try:
        TestEnvironment.validate_offset(options.port_offset)
    except ValueError as error:
        parser.error(str(error))
    with tempfile.TemporaryDirectory(prefix="tact-e2e-") as directory:
        environment = TestEnvironment(Path(directory), options.port_offset, origins(options.port_offset))
        args = extra[1:] if extra[:1] == ["--"] else extra
        return AcceptanceStack(ROOT, environment).run(options.dev, args)


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))
    raise SystemExit(run())
