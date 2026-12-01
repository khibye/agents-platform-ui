import { readdirSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import libCoverage from "istanbul-lib-coverage";
import libInstrument from "istanbul-lib-instrument";
import libReport from "istanbul-lib-report";
import reports from "istanbul-reports";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const app = path.join(root, "web/src");
const output = path.join(root, ".artifacts/frontend-coverage");
const raw = path.join(output, "raw");
const sources = JSON.parse(
  readFileSync(path.join(output, "sources.json"), "utf8"),
);
const map = libCoverage.createCoverageMap();
const files = existsSync(raw)
  ? readdirSync(raw).filter((filename) => filename.endsWith(".json"))
  : [];
if (files.length === 0)
  throw new Error(
    "No browser coverage snapshots. Run npm --prefix web run verify:frontend-coverage.",
  );

for (const name of files) {
  const snapshot = JSON.parse(readFileSync(path.join(raw, name), "utf8"));
  for (const [filename, coverage] of Object.entries(snapshot)) {
    if (!filename.startsWith(app + path.sep)) continue;
    if (!Object.hasOwn(sources, filename))
      throw new Error(`No matching build source for ${filename}`);
    map.addFileCoverage(coverage);
  }
}
if (!map.files().length)
  throw new Error("Browser coverage contains no application source files.");

// Every first-party executable source belongs in the denominator, including
// modules that no test or current entry point loads.
for (const [full, source] of Object.entries(sources)) {
  if (map.data[full]) continue;
  const instrumenter = libInstrument.createInstrumenter({
    esModules: true,
    parserPlugins: ["typescript", "jsx"],
    coverageGlobalScopeFunc: false,
  });
  instrumenter.instrumentSync(source, full);
  map.addFileCoverage(instrumenter.lastFileCoverage());
}

mkdirSync(output, { recursive: true });
const context = libReport.createContext({
  dir: path.join(output, "report"),
  coverageMap: map,
  sourceFinder: (file) => sources[file],
});
for (const format of ["text", "html", "json-summary", "lcovonly"])
  reports.create(format).execute(context);
const lines = map.getCoverageSummary().lines;
console.log(
  `Frontend E2E exercised ${lines.covered}/${lines.total} lines (${lines.pct}%). Required: 80%.`,
);
if (lines.pct < 80) process.exitCode = 1;
