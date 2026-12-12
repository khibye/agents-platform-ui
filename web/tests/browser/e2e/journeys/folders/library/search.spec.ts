import type { Locator } from "@playwright/test";
import { checkHistoryBounds } from "../history-bounds";
import { expect, test } from "../../../../../coverage/fixture";

async function expectAlignedGuide(toggle: Locator) {
  await expect.poll(() => toggle.evaluate((element) => {
    const branch = element.closest(".folderBranch")!;
    const children = branch.querySelector(":scope > .folderReveal > .folderRevealBody > .folderChildren")!;
    const icon = element.querySelector("svg:not(.folderChevron)")!;
    const guide = getComputedStyle(children, "::before");
    const box = children.getBoundingClientRect();
    const glyph = icon.getBoundingClientRect();
    const child = children.firstElementChild!.getBoundingClientRect();
    const rtl = getComputedStyle(children).direction === "rtl";
    const searching = element.closest(".history")!.hasAttribute("data-searching");
    if (!searching) {
      const chevron = element.querySelector(".folderChevron")!.getBoundingClientRect();
      if (!(rtl ? chevron.left >= glyph.right : chevron.right <= glyph.left)) return false;
    }
    if (branch.getBoundingClientRect().width < (searching ? 140 : 160)) {
      const nestedWidth = child.width;
      return guide.content === "none" && Math.abs(box.width - nestedWidth) <= 0.5;
    }
    const width = parseFloat(guide.inlineSize);
    const inset = parseFloat(guide.insetInlineStart) + width / 2;
    const center = rtl ? box.right - inset : box.left + inset;
    const gutter = (rtl ? center - child.right : child.left - center) - width / 2;
    return guide.content !== "none"
      && Math.abs(center - (glyph.left + glyph.width / 2)) <= 0.5
      && gutter >= 2;
  })).toBe(true);
}

for (const language of ["en", "he"]) {
  test(`folder search keeps nested context, restores collapse and bounds History (${language})`, async ({
    page,
  }) => {
    await page.route("**/v1/preferences", (route) =>
      route.fulfill({ json: { language, appearance: "light", revision: 0 } }),
    );
    const deepFolders = Array.from({ length: 5 }, (_, index) => ({
      id: `year-${index}`, name: `Year ${index + 1}`,
      parent_id: index ? `year-${index - 1}` : "current", revision: 0,
    }));
    const folders = [
      { id: "reading", name: "Reading group", parent_id: null, revision: 0 },
      { id: "orders", name: "Orders", parent_id: "reading", revision: 0 },
      { id: "receipts", name: "Receipts", parent_id: "orders", revision: 0 },
      { id: "current", name: "Current year", parent_id: "receipts", revision: 0 },
      ...deepFolders,
      ...Array.from({ length: 45 }, (_, index) => ({
        id: `extra-${index}`,
        name: `Shelf ${index}`,
        parent_id: null,
        revision: 0,
      })),
    ];
    await page.route(
      (url) => url.pathname === "/v1/threads",
      (route) => route.fulfill({
        json: {
          threads: [{
            id: "receipt-chat", title: "Book receipt", folder_id: deepFolders.at(-1)!.id,
            agent_id: "bookstore", last_message_at: Date.UTC(2026, 11, 12),
            messages: [], queue: [], queue_revision: 0, cursor: 0, run: null,
          }],
          folders,
        },
      }),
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
    const folderIds = ["reading", "orders", "receipts", "current", ...deepFolders.map(({ id }) => id)];
    const folderToggles = folderIds.map((id) =>
      sidebar.locator(`.folderToggle[data-folder-id="${id}"]`),
    );
    for (const folder of folderToggles) {
      await expect(folder.locator(".folderChevron")).toBeVisible();
      await folder.click();
      await expect(folder).toHaveAttribute("aria-expanded", "true");
      await expectAlignedGuide(folder);
    }
    await checkHistoryBounds(sidebar);
    await parent.click();
    await expect(parent).toHaveAttribute("aria-expanded", "false");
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
    for (const folder of folderToggles) {
      await expect(folder.locator(".folderChevron")).toBeHidden();
      await expectAlignedGuide(folder);
    }
    await expect(sidebar.getByRole("button", { name: "Book receipt", exact: true })).toBeVisible();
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
