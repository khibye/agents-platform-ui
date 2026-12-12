import { expect, test } from "../../../../../../coverage/fixture";
import { snapshot } from "../../../../support/control-snapshot";

test("browser Back restores the Workspace canvas scroll position", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 370 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/preferences", route =>
    route.fulfill({ json: { language: "en", appearance: "light", revision: 0 } }),
  );
  await page.route(url => url.pathname === "/v1/threads", route =>
    route.fulfill({ json: { threads: [] } }),
  );
  await page.goto("/#/workspace");
  const canvas = page.locator(".homeShell .work");
  await expect(canvas.getByRole("heading", { name: "Workspace", exact: true })).toBeVisible();
  const scrollTop = () => canvas.evaluate(node => node.scrollTop);
  await canvas.evaluate(node => node.scrollTo({ top: node.scrollHeight, behavior: "instant" }));
  await expect.poll(scrollTop).toBeGreaterThan(0);
  const original = await scrollTop();
  await page.getByRole("navigation", { name: "Pages" }).getByRole("link", { name: "Orchestration" }).click();
  await expect(page).toHaveURL(/#\/orchestration$/);
  await expect.poll(scrollTop).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/#\/workspace$/);
  await expect.poll(scrollTop).toBe(original);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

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

test("chat chooser rows use a restrained hover and retain keyboard focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "en", appearance: "light", revision: 0 },
  }));
  await page.goto("/#/conversations");
  const history = page.getByRole("complementary", { name: "History", exact: true });
  await history.getByRole("button", { name: "New chat", exact: true }).click();
  const single = page.getByRole("dialog", { name: "New chat" })
    .getByRole("button", { name: /^Single Chaser/ });
  await single.hover();
  await expect(single).toHaveCSS("border-radius", "8px");
  await expect(single).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await single.click();

  const directory = page.getByRole("dialog", { name: "Chaser directory" });
  const bookstore = directory.getByRole("button", { name: /^Bookstore/ });
  const mail = directory.getByRole("button", { name: /^Mail/ });
  await bookstore.hover();
  await expect(bookstore).toHaveCSS("border-radius", "8px");
  await expect(bookstore).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(mail).toBeDisabled();
  const hiddenSurface = await mail.evaluate(button => getComputedStyle(button).backgroundColor);
  await mail.hover();
  await expect(mail).toHaveCSS("background-color", hiddenSurface);
  await page.keyboard.press("Tab");
  await expect(directory.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(bookstore).toBeFocused();
  await expect(bookstore).toHaveCSS("outline-style", "solid");
});
