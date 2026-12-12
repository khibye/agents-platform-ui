import { expect, test } from "../../../../../../coverage/fixture";
import { editedThread, openEditorThread } from "../fixture";

test("an empty queue stays hidden after an older edit acknowledgement marks it paused", async ({
  page,
}) => {
  const thread = await openEditorThread(page);
  const text = "Check Piranesi at North";
  await page.route(
    "**/v1/threads/control-fixture/messages/prompt/edit",
    (route) => route.fulfill({
      json: { ...editedThread(thread, text), queue_paused: true },
    }),
  );
  await page.locator(".messageEditButton").click();
  await page.locator(".messageEditorField textarea").fill(text);
  await page.getByRole("button", { name: "Save and regenerate", exact: true }).click();
  await expect(page.locator(".userMessageText:not([aria-hidden])")).toHaveText(text);
  await expect(page.getByText("Queue paused", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Resume queue", exact: true })).toHaveCount(0);
});

test("queued follow-ups retain the pause explanation and resume control after regeneration", async ({
  page,
}) => {
  const thread = await openEditorThread(page, "en", true);
  const text = "Check Piranesi at North";
  await page.route(
    "**/v1/threads/control-fixture/messages/prompt/edit",
    (route) => route.fulfill({ json: editedThread(thread, text) }),
  );
  await page.locator(".messageEditButton").click();
  await page.locator(".messageEditorField textarea").fill(text);
  const save = page.getByRole("button", {
    name: "Save and regenerate",
    exact: true,
  });
  await save.hover();
  await expect(page.getByRole("tooltip")).toContainText(
    "Queued messages stay paused.",
  );
  await save.click();
  await expect(
    page.getByRole("button", { name: "Resume queue", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".queueMessage")).toHaveText(
    thread.queue.map((item) => item.text),
  );
});
