import { inspectUnresolved } from "../../support/conversation/unresolved";
import { expect, test } from "../../../../coverage/fixture";
import { delayControl, openSecondTab, startConversation } from "./tabs";

test("two tabs racing to steer one stopped queue item deliver it once and recover the same answer", async ({
  page,
}) => {
  const prompt = "Check availability for Piranesi at Central branch";
  const followUp = "Check the North branch instead";
  const first = await startConversation(page, prompt);
  await first.send(followUp);
  await expect(page.locator(".queue")).toContainText(followUp);
  await page.getByRole("button", { name: "Stop conversation" }).click();
  await expect(
    page.getByRole("button", { name: "Continue conversation" }),
  ).toBeVisible();
  const second = await openSecondTab(page);
  await expect(
    second.page.getByRole("button", { name: "Continue conversation" }),
  ).toBeVisible();
  await expect(second.page.locator(".queue")).toContainText(followUp);
  const stale = await delayControl(second.page);
  await second.page.getByRole("button", { name: "Steer now" }).click();
  const delayed = await stale.arrived;
  const queueId = delayed.request().postDataJSON().queue_id;
  expect(queueId).toBeTruthy();
  const winning = page.waitForResponse(
    (r) => r.url().endsWith("/control") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Steer now" }).click();
  const applied = await winning;
  expect(applied.status()).toBe(200);
  expect(applied.request().postDataJSON().queue_id).toBe(queueId);
  const conflicting = second.page.waitForResponse(
    (r) => r.url().endsWith("/control") && r.request().method() === "POST",
  );
  await delayed.continue();
  expect([404, 409]).toContain((await conflicting).status());
  await first.page.reload();
  for (const view of [first, second]) {
    await expect(view.primaryEvidence).toHaveAttribute(
      "href",
      /\/inventory\/north\/piranesi/,
    );
    await expect(view.questions).toHaveText([prompt, followUp]);
    await expect(view.page.locator(".queue")).toHaveCount(0);
  }
});

test("a delayed stop from an older tab cannot stop the replacement run", async ({
  page,
}) => {
  const first = await startConversation(page, "Check availability of Piranesi");
  const second = await openSecondTab(page);
  const stale = await delayControl(second.page);
  await second.page.getByRole("button", { name: "Stop conversation" }).click();
  const delayed = await stale.arrived;
  const oldRun = delayed.request().postDataJSON().run_id;
  await page.getByRole("button", { name: "Stop conversation" }).click();
  await expect(
    page.getByRole("button", { name: "Continue conversation" }),
  ).toBeVisible();
  const next = "Schedule a meeting in the calendar";
  const newRun = page.waitForResponse(
    (r) =>
      r.url().endsWith("/v1/chat/completions") &&
      r.request().method() === "POST",
  );
  await first.send(next);
  await newRun;
  await expect(first.questions.last()).toHaveText(next);
  const rejected = second.page.waitForResponse(
    (r) => r.url().endsWith("/control") && r.status() === 409,
  );
  await delayed.continue();
  await rejected;
  expect(oldRun).toBeTruthy();
  await second.page.reload();
  for (const view of [first, second]) {
    await inspectUnresolved(view.page, [next]);
    await expect(
      view.page.getByRole("button", { name: "Continue conversation" }),
    ).toHaveCount(0);
    await expect(view.questions).toHaveCount(2);
  }
});
