import { expect, test } from "../../../../../../coverage/fixture";
import { snapshot } from "../../../../support/control-snapshot";

test("browser Back keeps the independently scrolled History beside the welcome", async ({
  page,
}) => {
  const conversation = snapshot("stopped", null);
  const threads = Array.from({ length: 40 }, (_, index) => ({
    ...conversation,
    id: "scroll-thread-" + index,
    title: "Conversation " + index,
    last_message_at: conversation.last_message_at - index,
  }));
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads } }),
  );
  await page.route("**/v1/threads/scroll-thread-30", (route) =>
    route.fulfill({ json: threads[30] }),
  );
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: { language: "en", appearance: "light", revision: 0 },
    }),
  );
  await page.goto("/#/conversations");
  await expect(page).toHaveURL(/#\/workspace\?history=1$/);
  const sidebar = page.getByRole("complementary", {
    name: "History",
    exact: true,
  });
  const history = sidebar
    .getByRole("region", { name: "Chats", exact: true })
    .locator(".historySectionBody");
  const row = sidebar.getByRole("button", {
    name: "Conversation 30",
    exact: true,
  });
  await row.scrollIntoViewIfNeeded();
  const original = await history.evaluate((element) => element.scrollTop);
  expect(original).toBeGreaterThan(0);
  await row.click();
  await expect(page).toHaveURL(/\/chat\/scroll-thread-30$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/#\/workspace\?history=1$/);
  await expect
    .poll(() => history.evaluate((element) => element.scrollTop))
    .toBe(original);
  await expect(row).toBeInViewport();

  const archive = sidebar.getByRole("button", {
    name: "Archived",
    exact: true,
  });
  await archive.scrollIntoViewIfNeeded();
  const archiveOpener = page.url();
  const conversationScroll = await history.evaluate(
    (element) => element.scrollTop,
  );
  await archive.click();
  await expect(archive).toHaveAttribute("aria-expanded", "true");
  await expect(
    sidebar
      .getByRole("region", { name: "Archived", exact: true })
      .getByText("No archived chats.", { exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => history.evaluate((element) => element.scrollTop))
    .toBe(conversationScroll);
  await archive.click();
  await expect(archive).toHaveAttribute("aria-expanded", "false");
  await expect(page).toHaveURL(archiveOpener);
  await expect(archive).toBeInViewport();
});

test("empty history and archive offer a usable next action", async ({
  page,
}) => {
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads: [] } }),
  );
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: { language: "en", appearance: "light", revision: 0 },
    }),
  );
  await page.goto("/#/conversations");
  const history = page.getByRole("complementary", {
    name: "History",
    exact: true,
  });
  await expect(
    page.getByRole("heading", { name: "Workspace", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("main")
      .getByText("Your chats will appear here.", { exact: true }),
  ).toBeVisible();
  await history.getByRole("button", { name: "Archived", exact: true }).click();
  await expect(
    history.getByText("No archived chats.", { exact: true }),
  ).toBeVisible();
  await expect(
    history.getByRole("button", { name: "Back", exact: true }),
  ).toHaveCount(0);
  await history.getByRole("button", { name: "Archived", exact: true }).click();
  await history
    .getByRole("button", { name: "New chat", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "New chat" }),
  ).toBeFocused();
});
