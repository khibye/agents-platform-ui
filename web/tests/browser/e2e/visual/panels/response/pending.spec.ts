import { repositoryPath } from "../../../../paths";
import { expect, test } from "../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../support/control-snapshot";

const responseButtons = (page: import("@playwright/test").Page) =>
  page.locator(".assistantResponse button");
const waiting = "Working on your request.";

for (const hasHistory of [false, true]) {
  test(`live status stays visible with ${hasHistory ? "prior tool calls" : "only a waiting notice"}`, async ({
    page,
  }) => {
    const thread = snapshot("running", null);
    const progress = hasHistory
      ? ["Using the bookstore tool search_books.", waiting]
      : [waiting, waiting];
    // Keep the fixture run pending while the user inspects it.
    await page.route("**/v1/threads/*/events?*", () => {});
    await showCandidate(page, { ...thread, run: { ...thread.run, progress } });
    const status = page.locator(".live");
    await expect(status.locator(".liveLabel")).toHaveText("I’m on it");
    const activity = page.getByRole("button", { name: "Run activity" });
    await expect(status).toBeVisible();
    if (!hasHistory) {
      await expect(activity).toHaveCount(0);
      return;
    }
    await page.evaluate(() => document.fonts.ready);
    await activity.hover();
    await expect(activity).toHaveClass(/liveStatus/);
    await expect(responseButtons(page)).toHaveCount(1);
    await activity.focus();
    await activity.press("Enter");
    await expect(page.getByText("Search the book catalog")).toBeVisible();
    await expect(status).toHaveCount(1);
    await expect(status).toBeInViewport({ ratio: 1 });
    await status.press("Space");
    await expect(status).toHaveAttribute("aria-expanded", "false");
    await expect(
      page.getByRole("button", { name: "Jump to latest" }),
    ).toHaveCount(0);
  });
}

for (const [language, appearance, label] of [
  ["en", "light", "I’m on it"],
  ["he", "dark", "אני על זה"],
]) {
  test(`pending assistant shows localized, motion-aware status before the first event in ${language}`, async ({
    page,
  }) => {
    const thread = snapshot("running", null);
    const question = {
      id: "question",
      role: "user",
      content: "Is Piranesi available?",
    };
    await page.route("**/v1/threads/*/events?*", () => {});
    await showCandidate(
      page,
      { ...thread, messages: [question] },
      { language, appearance },
    );
    const response = page.locator(".assistantResponse");
    await expect(response.locator(".live")).toHaveText(label);
    await expect(response.locator(".activityToggle")).toHaveCount(0);
    const mark = response.locator(".liveMark");
    await expect(mark).toHaveAttribute("aria-hidden", "true");
    const layer = mark.locator("span").first();
    await expect(layer).toHaveCSS("animation-name", "none");
    await page.evaluate(() => document.fonts.ready);
    await response.screenshot({
      path: repositoryPath(
        `.artifacts/response-tools/waiting-${language}-${appearance}.png`,
      ),
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await response.locator(".live").hover();
    await expect
      .poll(async () =>
        mark.evaluate((node) => node.getBoundingClientRect().width),
      )
      .toBeGreaterThan(32);
    const amplitudes = await mark.evaluate(async (glyph) => {
      const dots = Array.from(glyph.children);
      const heights = dots.map(() => [] as number[]);
      const start = performance.now();
      while (performance.now() - start < 1550) {
        await new Promise(requestAnimationFrame);
        dots.forEach((dot, index) =>
          heights[index].push(dot.getBoundingClientRect().top),
        );
      }
      return heights.map((y) => Math.max(...y) - Math.min(...y));
    });
    expect(Math.min(...amplitudes)).toBeGreaterThan(5);
  });
}

test("streaming the answer retires the waiting indicator", async ({ page }) => {
  const thread = snapshot("running", null);
  const partial = "I found two editions";
  await page.route("**/v1/threads/*/events?*", () => {});
  await showCandidate(page, {
    ...thread,
    run: { ...thread.run, partial, progress: [waiting] },
  });
  await expect(page.locator(".streamingAnswer")).toHaveText(partial);
  await expect(page.locator(".liveStatus")).toHaveCount(0);
});
