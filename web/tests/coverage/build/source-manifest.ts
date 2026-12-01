import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

/** Keep reports tied to the compiled source, including any never-imported application modules. */
export function sourceManifest(root: string): Plugin {
  const app = path.join(root, "web/src");
  const sources: Record<string, string> = {};
  const isSource = (id: string) =>
    id.startsWith(app + path.sep) &&
    /\.[jt]sx?$/.test(id) &&
    !id.endsWith(".d.ts");

  return {
    name: "tact-coverage-source-manifest",
    apply: "build",
    enforce: "pre",
    buildStart() {
      for (const relative of readdirSync(app, {
        recursive: true,
        encoding: "utf8",
      })) {
        const id = path.join(app, relative);
        if (isSource(id)) sources[id] = readFileSync(id, "utf8");
      }
    },
    transform(code, id) {
      if (isSource(id)) sources[id] = code;
      return null;
    },
    closeBundle() {
      const output = path.join(root, ".artifacts/frontend-coverage");
      mkdirSync(output, { recursive: true });
      writeFileSync(path.join(output, "sources.json"), JSON.stringify(sources));
    },
  };
}
