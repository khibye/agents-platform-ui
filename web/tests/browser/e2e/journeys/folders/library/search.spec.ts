import { checkHistoryBounds } from "../history-bounds";
import { expect, test } from "../../../../../coverage/fixture";

for (const language of ["en", "he"]) {
  test(`folder search keeps nested context, restores collapse and bounds History (${language})`, async ({
    page,
  }) => {
    await page.route("**/v1/preferences", (route) =>
      route.fulfill({ json: { language, appearance: "light", revision: 0 } }),
    );
    const folders = [
      { id: "reading", name: "Reading group", parent_id: null, revision: 0 },
      { id: "orders", name: "Orders", parent_id: "reading", revision: 0 },
      { id: "receipts", name: "Receipts", parent_id: "orders", revision: 0 },
      ...Array.from({ length: 45 }, (_, index) => ({
        id: `extra-${index}`,
        name: `Shelf ${index}`,
        parent_id: null,
        revision: 0,
      })),
    ];
    await page.route(
      (url) => url.pathname === "/v1/threads",
      (route) => route.fulfill({ json: { threads: [], folders } }),
    );
    await page.goto("/#/conversations");
    const sidebar = page.locator("aside.sidebar");
    await expect(sidebar).toBeVisible();
    const parent = sidebar.getByRole("button", {
      name: "Reading group",
      exact: true,
    });
    await expect(parent).toHaveAttribute("aria-expanded", "false");
    const bounds = await sidebar
      .locator(".historyFolders")
      .evaluate((element) => ({
        height: element.clientHeight,
        total: element.scrollHeight,
        overflow: getComputedStyle(element).overflowY,
      }));
    expect(bounds.height).toBeGreaterThan(0);
    expect(bounds.total).toBeGreaterThan(bounds.height);
    expect(bounds.overflow).toBe("scroll");
    await checkHistoryBounds(sidebar);
    const label = language === "en" ? "Search" : "חיפוש";
    const trigger = sidebar.getByRole("button", { name: label, exact: true });
    await trigger.click();
    const input = sidebar.getByRole("textbox", { name: label, exact: true });
    await input.fill("Orders");
    await expect(parent).toBeVisible();
    await expect(
      sidebar.getByRole("button", { name: "Orders", exact: true }),
    ).toBeVisible();
    await expect(
      sidebar.getByRole("button", { name: "Receipts", exact: true }),
    ).toBeVisible();
    await expect(
      sidebar.getByRole("button", { name: "Shelf 1", exact: true }),
    ).toHaveCount(0);
    await input.fill("no match here");
    await expect(sidebar.locator(".folderRow")).toHaveCount(0);
    await input.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(parent).toHaveAttribute("aria-expanded", "false");
    await expect(
      sidebar.getByRole("button", { name: "Orders", exact: true }),
    ).toBeHidden();
  });
}
