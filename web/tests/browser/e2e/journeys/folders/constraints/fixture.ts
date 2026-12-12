import { expect, type Page } from "@playwright/test";
export async function capacityFixture(
  page: Page,
  language = "en",
  appearance = "light",
  overflowingChats = false,
) {
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({ json: { language, appearance, revision: 0 } }),
  );
  const folders = Array.from({ length: 6 }, (_, index) => ({
    id: `folder-${index}`,
    name: `Folder ${index}`,
    parent_id: null,
    revision: 0,
  }));
  const threads = Array.from({ length: overflowingChats ? 50 : 25 }, (_, index) => ({
    id: `chat-${index}`,
    title: `Chat ${index}`,
    archived: index > (overflowingChats ? 24 : 0),
    agent_id: "bookstore",
    bookmarks: [],
    metadataRevision: 0,
    last_message_at: 1764162000000 + index,
    messages: [],
    queue: [],
    queue_revision: 0,
    cursor: 0,
    run: null,
  }));
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads, folders } }),
  );
  await page.goto("/#/conversations");
  const sidebar = page.locator("aside.sidebar");
  await expect(sidebar).toBeVisible();
  await page
    .locator(".historyRail")
    .evaluate((element) =>
      Promise.all(
        element
          .getAnimations()
          .map((animation) => animation.finished.catch(() => {})),
      ),
    );
  return sidebar;
}
