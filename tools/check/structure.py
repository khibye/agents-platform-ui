"""Check the direct file count for maintained project directories."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXCLUDED = {".venv", ".artifacts", ".data", ".git", ".ruff_cache", ".pytest_cache",
            "preview", "__pycache__", "node_modules", "dist", "test-results", "playwright-report"}
violations = []
for directory, folders, files in os.walk(ROOT):
    folders[:] = [folder for folder in folders if folder not in EXCLUDED]
    owned = [name for name in files if name not in {".DS_Store", ".env"} and not name.startswith(".coverage")]
    if len(owned) > 3:
        violations.append(f"{Path(directory).relative_to(ROOT)}: {', '.join(sorted(owned))}")

if violations:
    raise SystemExit("\n".join(violations))

print("All maintained directories have at most three direct files.")
