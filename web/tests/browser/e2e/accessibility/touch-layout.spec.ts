import { expect, test } from "@playwright/test";
import { openLongConversation } from "../support/long-thread";

test.use({
  viewport: { width: 320, height: 520 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: "reduce",
});

test("touch controls remain reachable with fallback fonts and Hebrew chrome", async ({
  page,
}) => {
  await page.route("**/*.woff2", (route) => route.abort());
  await openLongConversation(page);
  await expect(page.locator(".turnMarks i")).not.toHaveCount(0);
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: { language: "he", appearance: "light", revision: 1 },
    }),
  );
  await page.getByRole("button", { name: /Switch to Hebrew/ }).tap();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(
    await page.locator("html").evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(320);
  for (const control of await page.locator(".globalbar .tools button").all()) {
    await expect(control).toBeInViewport({ ratio: 1 });
    const bounds = await control.boundingBox();
    expect(bounds!.width).toBeGreaterThanOrEqual(24);
    expect(bounds!.height).toBeGreaterThanOrEqual(24);
  }
  const marker = page.locator(".turnMarks button.highlighted");
  expect((await marker.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  await page.locator(".chatShell .work > .pageHeading button").tap();
  const menu = page.locator(".sidebar .historyItem .conversationMenu").first();
  await expect(menu).toHaveCSS("opacity", "1");
  await menu.tap();
  await expect(page.getByRole("menu")).toBeVisible();
});
