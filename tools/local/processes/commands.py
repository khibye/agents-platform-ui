from pathlib import Path

from .settings import ROOT, SERVICES


def server(python, module, port, *options):
    return [python, "-m", "uvicorn", module, *options, "--host", "127.0.0.1",
            "--port", str(port), "--no-access-log", "--no-server-header"]


def commands(offset, built, env):
    python = ROOT / "services/.venv/bin/python"
    if not python.exists():
        raise SystemExit("Run tools/tact setup first.")
    for name, port, module in SERVICES:
        yield name, server(python, f"{module}:app", port + offset)
    port = 5173 + offset
    if built:
        dist = Path(env.get("TACT_WEB_DIST", ROOT / "web/dist"))
        if not (dist / "index.html").is_file():
            raise SystemExit("Run tools/tact build before starting the compiled app.")
        yield "web", server(python, "services.web.host:create_app", port, "--factory")
    else:
        yield "web", [ROOT / "web/node_modules/.bin/vite", "--config",
                      "web/config/build/vite.config.ts", "--port", str(port)]
