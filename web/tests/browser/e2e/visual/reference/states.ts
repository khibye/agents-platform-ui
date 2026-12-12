import { approvedPreviewPath } from "../../../paths";
import { pathToFileURL } from "node:url";
import { expect, type Browser, type Page } from "@playwright/test";

export type Appearance = { language: "en" | "he"; dark: boolean };
export const appearances: Appearance[] = [
  { language: "en", dark: false },
  { language: "en", dark: true },
  { language: "he", dark: false },
  { language: "he", dark: true },
];
export const sizes = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 390, height: 844 },
};
export type Scene = "workspace" | "draft";

export async function prepareReference(
  browser: Browser,
  mode: Appearance,
  size: keyof typeof sizes,
) {
  const context = await browser.newContext({
    viewport: sizes[size],
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.addInitScript(({ language, dark }) => {
    localStorage.setItem("relay-studio-history", "[]");
    localStorage.setItem("relay-studio-language", JSON.stringify(language));
    localStorage.setItem("relay-studio-dark", JSON.stringify(dark));
  }, mode);
  await page.goto(
    pathToFileURL(approvedPreviewPath("index.html")).toString(),
  );
  return { context, page };
}

/** Deterministic data fixtures for pixel comparisons only. Journey specs exercise the real services. */
export async function prepareCandidate(
  page: Page,
  mode: Appearance,
  size: keyof typeof sizes,
) {
  await page.setViewportSize(sizes[size]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads: [] } }),
  );
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: {
        language: mode.language,
        appearance: mode.dark ? "dark" : "light",
        revision: 0,
      },
    }),
  );
  await page.goto("/");
}

export async function showScene(page: Page, mode: Appearance, scene: Scene) {
  await expect(page.locator(".workspaceOverview")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", mode.language);
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    mode.dark ? "dark" : "light",
  );
  if (scene === "draft") {
    const frozen = page.url().startsWith("file:");
    const title = mode.language === "he"
      ? (frozen ? /^סוכן יחיד/ : /^פתיחת צ׳אט/)
      : (frozen ? /^Single agent/ : /^Start a chat/);
    await page
      .getByRole("button", {
        name: title,
      })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: mode.language === "he" ? /חנות הספרים|Bookstore/ : /Bookstore/,
      })
      .click();
    await expect(page.locator("textarea")).toBeFocused();
  }
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

export const screenshotOptions = {
  animations: "disabled",
  caret: "hide",
  scale: "css",
} as const;
