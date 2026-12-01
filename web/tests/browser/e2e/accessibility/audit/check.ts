import { createRequire } from "node:module";
import type { Page, TestInfo } from "@playwright/test";
import type axe from "axe-core";
import { expect } from "@playwright/test";

const require = createRequire(import.meta.url);
const engine = require.resolve("axe-core/axe.min.js");
const tags = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22a",
  "wcag22aa",
  "best-practice",
];

export async function checkAccessibility(
  page: Page,
  state: string,
  info: TestInfo,
) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const findings = await page.evaluate(async (tags) => {
    const { violations } = await (
      window as Window & { axe: typeof axe }
    ).axe.run(document, { runOnly: { type: "tag", values: tags } });
    return violations.map(({ id, impact, helpUrl, nodes }) => ({
      rule: id,
      impact,
      helpUrl,
      nodes: nodes.map(({ target, failureSummary }) => ({
        target,
        reason: failureSummary,
      })),
    }));
  }, tags);
  if (findings.length) {
    await info.attach(state + "-accessibility.json", {
      body: JSON.stringify(findings, null, 2),
      contentType: "application/json",
    });
  }
  expect(findings, state + " accessibility issues").toEqual([]);
}

export async function installAuditEngine(page: Page) {
  await page.addScriptTag({ path: engine });
}
