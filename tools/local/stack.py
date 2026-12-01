"""Run the local integration environment as one supervised process group."""
import os
import signal
import sys

from processes.commands import commands
from processes.settings import ROOT, SERVICES, ensure_free, environment
from processes.supervisor import Supervisor


def main():
    offset = int(os.getenv("TACT_PORT_OFFSET", "0"))
    ensure_free([port + offset for _, port, _ in SERVICES] + [5173 + offset])
    env = environment(offset)
    supervisor = Supervisor(ROOT, env)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    try:
        supervisor.start(commands(offset, "--built" in sys.argv, env))
        print(f"Tact workspace: http://localhost:{5173 + offset}", flush=True)
        return supervisor.wait()
    except KeyboardInterrupt:
        return 0
    finally:
        supervisor.close()


if __name__ == "__main__":
    raise SystemExit(main())
