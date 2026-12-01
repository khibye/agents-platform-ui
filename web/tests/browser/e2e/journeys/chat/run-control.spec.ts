import { inspectUnresolved } from "../../support/conversation/unresolved";
import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

test("stop pauses dispatch and steering a queued request continues the thread", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  const original = "Check availability for Piranesi at Central branch";
  const next = "Check the North branch instead";
  await workspace.send(original);
  await expect(
    page.getByRole("button", { name: "Stop conversation" }),
  ).toBeVisible();
  await workspace.send(next);
  await expect(page.locator(".queue")).toContainText(next);
  await page.getByRole("button", { name: "Stop conversation" }).click();
  await expect(
    page.getByRole("button", { name: "Continue conversation" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Continue conversation" }),
  ).toBeVisible();
  await expect(workspace.questions).toHaveCount(1);
  await page.getByRole("button", { name: "Steer now" }).click();
  await expect(workspace.questions.last()).toHaveText(next);
  await expect(workspace.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/north\/piranesi/,
  );
  await expect(page.locator(".queue")).toHaveCount(0);
  await expect(
    page
      .locator(".assistantResponse")
      .last()
      .getByRole("button", { name: /Unresolved/i }),
  ).toHaveCount(0);
});

test("cross-system request displays the unresolved point and reason", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  const first = "Schedule a meeting for tomorrow";
  const second = "Email my colleague the agenda";
  const third = "schedule a reminder";
  const next = second + " and " + third;
  const options = page
    .locator(".pinnedChatTitle")
    .getByRole("button", { name: "Conversation options" });
  await options.click();
  await expect(page.getByRole("menuitem", { name: /Unresolved/i })).toHaveCount(
    0,
  );
  await page.keyboard.press("Escape");
  await workspace.send(first);
  await expect(workspace.questions).toHaveText([first]);
  await inspectUnresolved(page, [first]);
  await workspace.send(next);
  await expect(workspace.questions).toHaveText([first, next]);
  await expect(
    page.getByText("This request needs another system.", { exact: true }),
  ).toHaveCount(2);
  await inspectUnresolved(page, [second, third], 1);
  await inspectUnresolved(page, [first], 0);
  await options.click();
  await expect(page.getByRole("menuitem", { name: /Unresolved/i })).toHaveCount(
    0,
  );
  await page.keyboard.press("Escape");
});
