import { inspectUnresolved } from "../../support/conversation/unresolved";
import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

test("workspace destinations retain the signed-in account and retire the unused pages", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  const single = page.getByRole("button", { name: /^Single agent/ });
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
  await expect(page.getByRole("heading", { name: "Monday briefing", exact: true })).toBeVisible();
  await expect(page.getByText("Design preview", { exact: true })).toBeVisible();
  await home();
  await page.locator(".resourceMenu summary").click();
  await page
    .getByRole("button", { name: "Connected systems", exact: true })
    .click();
  await expect(page.locator(".hubrow").first()).toHaveText(
    "Bookstore · Connected",
  );
  await page
    .getByRole("button", { name: "Organization sign-in", exact: true })
    .click();
  await expect(page).toHaveURL(/preferences$/);
  const account = page.locator(".platformRow").filter({ hasText: "Organization sign-in" });
  await expect(account).toContainText("charlie");
  await expect(account.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("button", { name: "Organization sign-in", exact: true })).toBeVisible();
  await home();
  await page.locator(".resourceMenu summary").click();
  await page
    .getByRole("button", { name: "Notifications", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Desktop notifications", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".notificationSettings").getByRole("status"),
  ).toBeVisible();

  await page
    .locator(".globalbar")
    .getByRole("button", { name: "Preferences", exact: true })
    .click();
  await expect(
    page.locator(".platformRow").filter({ hasText: "Organization sign-in" }),
  ).toContainText("charlie");
  await expect(
    page.locator(".platformRow").filter({ hasText: "Interface language" }),
  ).toContainText("English");
  const appearance = page
    .locator(".globalbar")
    .getByRole("button", { name: "Change appearance" });
  const before = await page.locator("html").getAttribute("data-theme");
  const next = before === "dark" ? "light" : "dark";
  try {
    await appearance.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", next);
    await page.reload();
    await expect(
      page
        .locator(".platformRow")
        .filter({ hasText: "Change using the appearance icon" }),
    ).toContainText(next === "dark" ? "Dark" : "Light");
  } finally {
    if ((await page.locator("html").getAttribute("data-theme")) !== before)
      await appearance.click();
  }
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
