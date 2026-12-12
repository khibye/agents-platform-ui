import { expect, type Page } from "@playwright/test";
export async function historyFixture(
  page: Page,
  language = "en",
  appearance = "light",
  alternative = false,
) {
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({ json: { language, appearance, revision: 0 } }),
  );
  const thread = {
    id: "rail",
    title: "Saved chat",
    agent_id: "bookstore",
    archived: false,
    bookmarks: [],
    metadataRevision: 0,
    last_message_at: 1764162000000,
    messages: [],
    queue: [],
    queue_revision: 0,
    cursor: 0,
    run: null,
  };
  const other = { ...thread, id: "other", title: "Another chat", last_message_at: thread.last_message_at - 1 };
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) =>
      route.fulfill({
        json: {
          threads: alternative ? [thread, other] : [thread],
          folders: [
            { id: "folder", name: "Folder", parent_id: null, revision: 0 },
          ],
        },
      }),
  );
  await page.route("**/v1/threads/rail", (route) =>
    route.fulfill({ json: thread }),
  );
  if (alternative) await page.route("**/v1/threads/other", (route) =>
    route.fulfill({ json: other }),
  );
  await page.goto("/#/chat/rail");
  const sidebar = page.locator(".historyRail");
  if ((await sidebar.getAttribute("data-open")) === "false")
    await page.locator(".historyToggle").click();
  await expect(sidebar).toHaveAttribute("data-open", "true");
  await sidebar.evaluate((element) =>
    Promise.all(
      element
        .getAnimations()
        .map((animation) => animation.finished.catch(() => {})),
    ),
  );
  return sidebar;
}
