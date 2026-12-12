import { expect, test } from "../../../../../../coverage/fixture";
import { mockSearchHistory } from "./fixture";

for (const language of ["en", "he"] as const) {
  test(`History result menus keep the search and stay on their row (${language})`, async ({ page }) => {
    await mockSearchHistory(page, language);
    await page.goto("/#/conversations");
    const sidebar = page.locator("aside.sidebar");
    const label = language === "he" ? "חיפוש" : "Search";
    await sidebar.getByRole("button", { name: label, exact: true }).click();
    const search = sidebar.getByRole("textbox", { name: label, exact: true });
    const originalUrl = page.url();
    const cases = [
      {
        query: "West branch", row: sidebar.locator('[data-folder-drop="west"]'),
        title: "West branch", action: language === "he" ? "מחיקת תיקייה" : "Delete folder",
      },
      {
        query: "Original unfiled", row: sidebar.locator('[data-history-chat="older"]'),
        title: "Original unfiled chat", action: language === "he" ? "מחיקת צ'אט" : "Delete chat",
      },
    ];

    for (const { query, row, title, action } of cases) {
      await search.fill(query);
      const more = row.locator(".conversationMenu");
      await more.scrollIntoViewIfNeeded();
      const offset = () => row.evaluate((element) => element.closest(".historySectionBody")!.scrollTop);
      const before = await offset();
      await more.click();
      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();
      await expect(more).toHaveAttribute("aria-expanded", "true");
      await expect(search).toHaveValue(query);
      await expect(page).toHaveURL(originalUrl);
      expect(await offset()).toBe(before);
      await menu.getByRole("menuitem", { name: action, exact: true }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toContainText(title);
      await dialog.getByRole("button", { name: language === "he" ? "ביטול" : "Cancel", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(search).toHaveValue(query);
      await expect(more).toBeFocused();
      await expect(page).toHaveURL(originalUrl);
    }
    await page.locator(".workspaceOverview h1").click();
    await expect(search).toHaveCount(0);
  });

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
