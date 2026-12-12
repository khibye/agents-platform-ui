import { expect, test } from "../../../../../../coverage/fixture";

test("agent filters combine selections and carry across Workspace search and History", async ({ page }) => {
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "en", appearance: "dark", revision: 0 },
  }));
  const thread = (id: string, title: string, agent_id: string, folder_id: string | null = null, archived = false) => ({
    id, title, agent_id, folder_id, archived, bookmarks: [], messages: [], queue: [],
    last_message_at: 1764162000000, queue_revision: 0, cursor: 0, run: null,
  });
  await page.route(url => url.pathname === "/v1/threads", route => route.fulfill({ json: {
    folders: [
      { id: "work", name: "Work", parent_id: null, revision: 0 },
      { id: "records", name: "Records", parent_id: "work", revision: 0 },
    ],
    threads: [
      thread("books", "Books report", "bookstore"),
      thread("mail", "Mail report", "mail"),
      thread("nested", "Filed mail report", "mail", "records"),
      thread("archive", "Old mail report", "mail", null, true),
      thread("old-books", "Old books report", "bookstore", null, true),
    ],
  } }));
  await page.goto("/#/workspace");
  const recent = page.locator(".recentWork");
  await expect(recent.getByRole("button", { name: /Books report/ })).toBeVisible();
  await recent.getByRole("button", { name: "Filter by Chaser", exact: true }).press("Enter");
  const menu = page.getByRole("menu", { name: "Filter by Chaser" });
  const mail = menu.getByRole("menuitemcheckbox", { name: "Mail", exact: true });
  const books = menu.getByRole("menuitemcheckbox", { name: "Bookstore", exact: true });
  await mail.click();
  await expect(mail).toBeChecked();
  await expect(recent.getByRole("button", { name: /Books report/ })).toHaveCount(0);
  await books.click();
  await expect(books).toBeChecked();
  await expect(recent.getByRole("button", { name: /Books report/ })).toBeVisible();
  await books.click();
  await page.keyboard.press("Escape");
  await expect(recent.getByRole("button", { name: "Filter by Chaser · 1 selected" })).toBeFocused();

  await recent.getByRole("button", { name: "Search", exact: true }).click();
  const search = recent.getByRole("textbox", { name: "Search", exact: true });
  await search.fill("report");
  await expect(recent.getByRole("button", { name: "Filed mail report", exact: true })).toBeVisible();
  await expect(recent.getByRole("button", { name: "Books report", exact: true })).toHaveCount(0);
  await recent.getByRole("button", { name: /Filter by Chaser/ }).click();
  await expect(search).toHaveValue("report");
  await expect(mail).toBeChecked();
  await page.keyboard.press("Escape");
  await page.evaluate(() => { window.location.hash = "/workspace?history=1"; });
  const history = page.getByRole("complementary", { name: "History" });
  await expect(history.getByRole("button", { name: /Filter by Chaser · 1 selected/ })).toBeVisible();
  await expect(history.getByRole("button", { name: "Mail report", exact: true })).toBeVisible();
  await history.getByRole("button", { name: "Work", exact: true }).click();
  await history.getByRole("button", { name: "Records", exact: true }).click();
  await expect(history.getByRole("button", { name: "Filed mail report", exact: true })).toBeVisible();
  await history.getByRole("button", { name: "Search", exact: true }).click();
  const historySearch = history.getByRole("textbox", { name: "Search", exact: true });
  await historySearch.fill("report");
  await expect(history.getByRole("button", { name: "Filed mail report", exact: true })).toBeVisible();
  await expect(history.getByRole("button", { name: "Books report", exact: true })).toHaveCount(0);
  await historySearch.press("Escape");
  await history.getByRole("button", { name: "Archived", exact: true }).click();
  await expect(history.getByRole("button", { name: "Restore chat · Old mail report" })).toBeVisible();
  await expect(history.getByRole("button", { name: "Restore chat · Old books report" })).toHaveCount(0);
  await history.getByRole("button", { name: /Filter by Chaser/ }).click();
  await menu.getByRole("menuitem", { name: "Show all Chasers" }).click();
  await expect(history.getByRole("button", { name: "Restore chat · Old books report" })).toBeVisible();
  await expect(history.getByRole("button", { name: "Books report", exact: true })).toBeVisible();
});

test("the filter opens without page overflow in compact Hebrew History", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "he", appearance: "light", revision: 0 },
  }));
  await page.route(url => url.pathname === "/v1/threads", route => route.fulfill({ json: {
    folders: [],
    threads: [{
      id: "books", title: "ספרים", agent_id: "bookstore", archived: false,
      last_message_at: 1764162000000, messages: [], queue: [], queue_revision: 0, cursor: 0,
    }],
  } }));
  await page.goto("/#/workspace?history=1");
  const history = page.getByRole("complementary", { name: "היסטוריה" });
  const trigger = history.getByRole("button", { name: "סינון לפי צ׳ייסר" });
  await trigger.press("Enter");
  const menu = page.getByRole("menu", { name: "סינון לפי צ׳ייסר" });
  await expect(menu).toHaveAttribute("dir", "rtl");
  await expect(menu.getByRole("menuitemcheckbox", { name: "חנות הספרים" })).toBeVisible();
  const bounds = await menu.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});
