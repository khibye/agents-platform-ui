import { expect, test } from "../../../../../../coverage/fixture";
import { mockSearchHistory } from "./fixture";

for (const language of ["en", "he"] as const) {
  test(`search reveals the original History row and shows working status (${language})`, async ({ page }) => {
    await mockSearchHistory(page, language);
    await page.goto("/#/conversations");
    const sidebar = page.locator("aside.sidebar");
    const busy = sidebar.locator('[data-history-chat="busy"]');
    const progress = busy.locator(".historyWorking");
    await expect(progress.locator(".historyRing")).toHaveCSS("animation-name", "historyProgress");
    const mark = (await progress.boundingBox())!;
    const menu = (await busy.locator(".conversationMenu").boundingBox())!;
    expect(language === "en" ? mark.x + mark.width <= menu.x : mark.x >= menu.x + menu.width).toBe(true);

    if (language === "he") await page.emulateMedia({ reducedMotion: "reduce" });
    if (language === "he") await expect(progress.locator(".historyRing")).toHaveCSS("animation-name", "none");
    const label = language === "he" ? "חיפוש" : "Search";
    await sidebar.getByRole("button", { name: label, exact: true }).click();
    await sidebar.getByRole("textbox", { name: label, exact: true }).fill("Original unfiled");
    const result = sidebar.getByRole("button", { name: "Original unfiled chat", exact: true });
    await result.click();
    await expect(page).toHaveURL(/\/chat\/older$/);
    await expect(sidebar.getByRole("textbox", { name: label })).toHaveCount(0);
    await expect(result).toHaveAttribute("aria-current", "page");
    await expect(result).toBeInViewport({ ratio: 1 });
    expect(await result.evaluate(el => el.closest(".historySectionBody")!.scrollTop)).toBeGreaterThan(100);
  });
}

test("selecting a folder from Workspace opens its first chat and reveals its hierarchy", async ({ page }) => {
  await mockSearchHistory(page);
  await page.goto("/");
  const recent = page.locator(".recentWork");
  await recent.getByRole("button", { name: "Search", exact: true }).click();
  await recent.getByRole("textbox", { name: "Search" }).fill("West branch");
  await recent.getByRole("button", { name: "West branch", exact: true }).click();
  await expect(page).toHaveURL(/\/chat\/newest-west$/);
  const sidebar = page.locator("aside.sidebar");
  for (const name of ["West branch", "Warehouse"]) {
    await expect(sidebar.getByRole("button", { name, exact: true })).toHaveAttribute("aria-expanded", "true");
  }
  const row = sidebar.getByRole("button", { name: "Newest warehouse chat", exact: true });
  await expect(row).toBeInViewport({ ratio: 1 });
  expect(await row.evaluate(el => el.closest(".historySectionBody")!.scrollTop)).toBeGreaterThan(100);
});
