import { rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
rmSync(new URL("../../../.artifacts/frontend-coverage/raw/", import.meta.url), {
  recursive: true,
  force: true,
});
const result = spawnSync(
  "python3",
  ["tests/run-e2e.py", "--built", "--", "--max-failures=3"],
  {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, TACT_WEB_COVERAGE: "1" },
  },
);
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
await import("./report.mjs");
