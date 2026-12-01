import { inspectUnresolved } from "../../support/conversation/unresolved";
import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

test("workspace destinations retain the signed-in account and distinguish sample views", async ({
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
  for (const [name, heading] of [
    ["Orchestration", "Monday briefing"],
    ["Schedules", "Schedules"],
    ["Memory", "Memory"],
  ]) {
    await page.getByRole("button", { name: new RegExp("^" + name) }).click();
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Design preview", { exact: true }),
    ).toBeVisible();
    await home();
  }
  await page.getByRole("button", { name: "Reports", exact: true }).click();
  await expect(page.locator("figcaption")).toContainText("sample report");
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
  await expect(page.locator(".contextPanel")).toContainText("charlie");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await home();
  await page.locator(".resourceMenu summary").click();
  await page
    .getByRole("button", { name: "Notifications", exact: true })
    .click();
  await expect(page.getByText("No new notifications.")).toBeVisible();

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
    .getByRole("button", { name: "Conversation options" })
    .click();
  await page.getByRole("menuitem", { name: "Archive conversation" }).click();
  await expect(page).not.toHaveURL(threadUrl);
  await page.getByRole("link", { name: "Workspace", exact: true }).click();
  await workspace.newConversation();
  await page.getByRole("button", { name: "Archived", exact: true }).click();
  await expect(
    page
      .getByRole("region", { name: "Archived conversations" })
      .getByRole("heading", { name: "Archived conversations" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Restore conversation · " + prompt })
    .click();
  await expect(page).toHaveURL(threadUrl);
  await expect(workspace.questions).toContainText(prompt);
  await inspectUnresolved(page, [prompt]);
});
