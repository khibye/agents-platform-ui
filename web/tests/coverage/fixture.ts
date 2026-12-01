import { test as base, type BrowserContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const storagePrefix = "tact-e2e-coverage:";
const raw = fileURLToPath(
  new URL("../../../.artifacts/frontend-coverage/raw", import.meta.url),
);

/**
 * Capture each document before it is replaced and any still-open pages before
 * context disposal. The origin partition keeps SSO callbacks and source apps isolated.
 */
export async function coverageContext(
  context: BrowserContext,
): Promise<() => Promise<void>> {
  if (process.env.TACT_WEB_COVERAGE !== "1") return async () => {};
  await context.addInitScript(
    ({ prefix }) => {
      const key = prefix + crypto.randomUUID();
      window.addEventListener("pagehide", () => {
        const counters = (window as Window & { __coverage__?: object })
          .__coverage__;
        if (counters) localStorage.setItem(key, JSON.stringify(counters));
      });
    },
    { prefix: storagePrefix },
  );

  return async () => {
    const open = await Promise.all(
      context
        .pages()
        .map((page) =>
          page.evaluate(
            () =>
              (window as Window & { __coverage__?: object }).__coverage__ ??
              null,
          ),
        ),
    );
    const storage = await context.storageState();
    const previous = storage.origins
      .flatMap((origin) => origin.localStorage)
      .filter((item) => item.name.startsWith(storagePrefix))
      .map((item) => item.value);
    const measurements = [
      ...previous,
      ...open.filter(Boolean).map((value) => JSON.stringify(value)),
    ];
    await mkdir(raw, { recursive: true });
    await Promise.all(
      measurements.map((value) =>
        writeFile(path.join(raw, randomUUID() + ".json"), value),
      ),
    );
  };
}

export const test = base.extend({
  context: async ({ context }, use) => {
    const collect = await coverageContext(context);
    try {
      await use(context);
    } finally {
      await collect();
    }
  },
});
export { expect } from "@playwright/test";
