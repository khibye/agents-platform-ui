import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";

test("queued edits borrow the composer and dispatch in the revised order after continuation", async ({
  page,
}) => {
  const chat = new Workspace(page);
  await chat.open();
  await chat.newConversation();
  const initial = "Check availability of Piranesi at Central branch";
  const first = "Check availability of Piranesi at West branch";
  const second = "Check availability of Piranesi at North branch";
  await chat.send(initial);
  const stop = page.getByRole("button", { name: "Stop conversation" });
  await expect(stop).toBeVisible();
  const queue = page.locator(".queue");
  await chat.send(first);
  await expect(queue).toContainText(first);
  await chat.send(second);
  await expect(queue).toContainText(second);
  await stop.click();
  const resume = page.getByRole("button", { name: "Continue conversation" });
  await expect(resume).toBeVisible();
  const rows = queue.getByRole("group");
  const grip = rows.nth(1).locator(".queueGrip");
  await expect(grip).toBeVisible();
  await grip.press("Space");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await expect(rows.first()).toContainText(second);

  const draft = "My unsent notes";
  await chat.editor.fill(draft);
  await rows
    .first()
    .getByRole("button", { name: "Edit queued message" })
    .click();
  await expect(chat.editor).toHaveValue(second);
  const revised = "Show the inventory for Piranesi at North branch";
  await chat.send(revised);
  await expect(chat.editor).toHaveValue(draft);
  await expect(rows.first()).toContainText(revised);
  await page.reload();
  await expect(rows.nth(1)).toContainText(first);
  await expect(chat.questions).toHaveText([initial]);
  await resume.click();
  await expect(chat.questions).toHaveText([initial, revised, first]);
  await expect(chat.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/west\/piranesi$/,
  );
  await expect(queue).toHaveCount(0);
});
