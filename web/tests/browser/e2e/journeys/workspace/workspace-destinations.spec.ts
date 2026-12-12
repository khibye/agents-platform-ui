import { inspectUnresolved } from "../../support/conversation/unresolved";
import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

for (const [locale, appearance, ink, brand, startChat, directory, newChaser, orchestrationHeading] of [
  ["en", "light", "black", "Ace", /^Start a chat/, "Chaser directory", "Create Chaser", "Many Chasers. One answer."],
  ["he", "dark", "white", "אס", /^פתיחת צ׳אט/, "ספריית צ׳ייסרים", "יצירת צ׳ייסר", "כמה צ׳ייסרים. תשובה אחת."],
] as const) {
  test(`Ace and Chaser branding is localized in ${locale}`, async ({ page }) => {
    await page.route("**/v1/preferences", route => route.fulfill({
      json: { language: locale, appearance, revision: 0 },
    }));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    const wordmark = page.getByRole("link", { name: brand, exact: true });
    await expect(wordmark).toBeVisible();
    const logo = wordmark.locator("img");
    await expect(logo).toHaveAttribute("src", new RegExp(`ace-${ink}(-[^/]+)?\\.png$`));
    await expect.poll(() => logo.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    for (const width of [1512, 390, 320]) {
      await page.setViewportSize({ width, height: 859 });
      const ink = await logo.evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        const bounds = img.getBoundingClientRect();
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bounds.width);
        canvas.height = Math.round(bounds.height);
        const context = canvas.getContext("2d")!;
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
        let left = canvas.width, right = 0, top = canvas.height;
        for (let y = 0; y < canvas.height; y++) {
          for (let x = 0; x < canvas.width; x++) {
            if (data[(y * canvas.width + x) * 4 + 3] >= 128) {
              left = Math.min(left, x);
              right = Math.max(right, x);
              top = Math.min(top, y);
            }
          }
        }
        return { left: bounds.left + left, top: bounds.top + top, width: right - left + 1 };
      });
      expect(ink.width).toBeGreaterThanOrEqual(width > 820 ? 49 : 42);
      expect(ink.top).toBeGreaterThanOrEqual(5);
      expect(Math.abs(ink.left - ink.top)).toBeLessThanOrEqual(1.5);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page).toHaveTitle(new RegExp(`^${brand} · `));

    await page.getByRole("button", { name: startChat }).click();
    await expect(page.getByRole("dialog", { name: directory })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto("/#/orchestration");
    await expect(page.getByRole("heading", { name: orchestrationHeading })).toBeVisible();
    await page.goto("/#/connections");
    await expect(page.getByRole("button", { name: newChaser, exact: true })).toBeVisible();
  });
}

test("workspace destinations retain the signed-in account and retire the unused pages", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  const single = page.getByRole("button", { name: /^Start a chat/ });
  await single.focus();
  await single.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(single).toBeFocused();
  const home = () =>
    page.getByRole("link", { name: "Workspace", exact: true }).click();
  for (const name of ["Approvals", "Schedules", "Memory", "Reports"]) {
    await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
    await page.goto("/#/" + name.toLowerCase());
    await expect(page.getByRole("heading", { name: "Workspace", exact: true })).toBeVisible();
  }
  await page.goto("/#/design/message-actions");
  await expect(page.getByRole("heading", { name: "Workspace", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Orchestration/ }).click();
  await expect(page.getByRole("heading", { name: "Many Chasers. One answer.", exact: true })).toBeVisible();
  await expect(page.getByText("Coming soon", { exact: true })).toBeVisible();
  await expect(page.getByText(/calls specialist Chasers as tools/)).toBeVisible();
  await expect(page.getByText("Monday briefing", { exact: true })).toHaveCount(0);
  await home();
  await page.locator(".resourceMenu summary").click();
  await page
    .getByRole("button", { name: "Connected systems", exact: true })
    .click();
  await expect(page.locator(".connectionRow").filter({ hasText: "Bookstore" })).toBeVisible();
  const settings = page.getByRole("button", { name: "Preferences", exact: true });
  const preferences = page.getByRole("dialog", { name: "Preferences", exact: true });
  await settings.click();
  await expect(page).toHaveURL(/connections$/);
  const account = preferences.locator(".platformRow").filter({ hasText: "Organization sign-in" });
  await expect(account).toContainText("charlie");
  await expect(account.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(preferences).toBeHidden();
  await expect(settings).toBeFocused();
  await home();
  await page.locator(".resourceMenu summary").click();
  await expect(page.getByRole("button", { name: "Notifications", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Notifications", exact: true })).toHaveCount(0);
  await page.goto("/#/notifications");
  await expect(page).toHaveURL(/#\/workspace$/);
  await expect(preferences.getByRole("heading", { name: "Preferences", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Workspace", exact: true })).toBeVisible();
  await expect(preferences).toBeHidden();

  await page
    .locator(".globalbar")
    .getByRole("button", { name: "Preferences", exact: true })
    .click();
  await expect(
    page.locator(".platformRow").filter({ hasText: "Organization sign-in" }),
  ).toContainText("charlie");
  await expect(preferences.locator(".platformRow > div > strong")).toHaveText([
    "Organization sign-in",
    "Desktop notifications",
  ]);
  await expect(page.locator(".pageHeading")).toHaveCount(0);
  await expect(
    page.locator(".globalbar").getByRole("button", { name: /^Switch to Hebrew/ }),
  ).toBeVisible();
  const appearance = page
    .locator(".globalbar")
    .getByRole("button", { name: "Change appearance" });
  const before = await page.locator("html").getAttribute("data-theme");
  const next = before === "dark" ? "light" : "dark";
  try {
    await appearance.click();
    await expect(preferences).toBeHidden();
    await expect(page.locator("html")).toHaveAttribute("data-theme", next);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", next);
  } finally {
    if ((await page.locator("html").getAttribute("data-theme")) !== before)
      await appearance.click();
  }
});

test("the Hebrew orchestration preview fits a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "he", appearance: "dark", revision: 0 },
  }));
  await page.goto("/#/orchestration");
  await expect(page.getByRole("heading", { name: "כמה צ׳ייסרים. תשובה אחת." })).toBeVisible();
  await expect(page.getByText("בקרוב", { exact: true })).toBeVisible();
  expect(await page.locator("html").evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(320);
});

test("archiving and restoring a saved conversation keeps its content and stable route", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  const prompt = "Schedule a meeting " + Date.now();
  await workspace.send(prompt);
  await expect(workspace.questions).toContainText(prompt);
  await inspectUnresolved(page, [prompt]);
  const threadUrl = page.url();
  await page
    .locator(".pinnedChatTitle")
    .getByRole("button", { name: "Chat options" })
    .click();
  await page.getByRole("menuitem", { name: "Archive chat" }).click();
  await expect(page).not.toHaveURL(threadUrl);
  await page.getByRole("link", { name: "Workspace", exact: true }).click();
  await workspace.newConversation();
  const history = page.getByRole("complementary", {
    name: "History",
    exact: true,
  });
  const archived = history.getByRole("region", {
    name: "Archived",
    exact: true,
  });
  const toggle = archived.getByRole("button", {
    name: "Archived",
    exact: true,
  });
  if ((await toggle.getAttribute("aria-expanded")) === "false")
    await toggle.click();
  await expect(archived.locator(".archivedRows")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await history
    .getByRole("button", { name: "Restore chat · " + prompt })
    .click();
  await expect(page).toHaveURL(threadUrl);
  await expect(workspace.questions).toContainText(prompt);
  await inspectUnresolved(page, [prompt]);
});

test("a legacy Preferences link can be closed and reopened while the panel is exiting", async ({ page }) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const fallback = await page.addStyleTag({
    content: ".preferencesPanel[data-state=closed] { animation-duration: 2s !important; }",
  });
  await page.goto("/#/preferences");
  await expect(page).toHaveURL(/#\/workspace$/);

  const trigger = page.getByRole("button", { name: "Preferences", exact: true });
  const panel = page.getByRole("dialog", { name: "Preferences", exact: true });
  const title = panel.getByRole("heading", { name: "Preferences", exact: true });
  await expect(title).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused({ timeout: 500 });
  await expect(page.locator(".preferencesPanel[data-state=closed]")).toHaveAttribute("inert", "");
  await page.keyboard.press("Enter");
  await expect(title).toBeFocused();
  await fallback.evaluate((style) => style.remove());

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.locator(".preferencesPanel")).toHaveCount(0);
  await page.reload();
  await expect(panel).toHaveCount(0);
});
