import { expect, test } from "../../../../../coverage/fixture";
import { emptyHistory } from "./fixture";
import { snapshot } from "../../../support/control-snapshot";

test("Chats opens the familiar History beside Workspace without saved chats", async ({
  page,
}) => {
  await emptyHistory(page);
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Pages", exact: true })
    .getByRole("link", { name: "Chats", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/workspace\?history=1$/);
  await expect(
    page.getByRole("heading", { name: "Workspace", exact: true }),
  ).toBeVisible();
  const sidebar = page.getByRole("complementary", {
    name: "History",
    exact: true,
  });
  await expect(
    sidebar.getByRole("region", { name: "Folders", exact: true }),
  ).toBeVisible();
  await expect(
    sidebar.getByRole("region", { name: "Chats", exact: true }),
  ).toBeVisible();
  await expect(
    sidebar.getByRole("region", { name: "Archived", exact: true }),
  ).toBeVisible();
  await expect(
    sidebar.getByRole("button", { name: "Reading group", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Chats", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(
    sidebar.getByRole("button", { name: "Reading group", exact: true }),
  ).toBeVisible();
});

test("legacy Chats bookmarks redirect to Workspace with History", async ({
  page,
}) => {
  await emptyHistory(page);
  await page.goto("/#/conversations");
  await expect(page).toHaveURL(/#\/workspace\?history=1$/);
  await expect(
    page.getByRole("complementary", { name: "History", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Workspace", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".conversationLibrary")).toHaveCount(0);
});

test("Chats selects the most recent active chat and skips newer archived chats", async ({
  page,
}) => {
  const base = { ...snapshot("stopped", null), queue: [], run: null };
  const threads = [
    {
      ...base,
      id: "older",
      title: "Older conversation",
      last_message_at: 1764162000000,
    },
    {
      ...base,
      id: "archived",
      title: "Archived conversation",
      archived: true,
      last_message_at: 1764162002000,
    },
    {
      ...base,
      id: "recent",
      title: "Recent conversation",
      last_message_at: 1764162001000,
    },
  ];
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: { language: "en", appearance: "light", revision: 0 },
    }),
  );
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads } }),
  );
  await page.route("**/v1/threads/recent", (route) =>
    route.fulfill({ json: threads[2] }),
  );
  await page.goto("/#/notifications");
  await page
    .getByRole("navigation", { name: "Pages", exact: true })
    .getByRole("link", { name: "Chats", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/chat\/recent$/);
  await expect(page.locator(".pinnedChatTitle")).toContainText(
    "Recent conversation",
  );
  await expect(
    page.getByRole("complementary", { name: "History", exact: true }),
  ).toBeVisible();
});
