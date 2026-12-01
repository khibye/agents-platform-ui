import { expect, test } from "../../../../../coverage/fixture";
import { delayControl, openSecondTab, startConversation } from "../tabs";

test("a stale stop cannot stop the same run again after a different tab resumes it", async ({
  page,
}) => {
  const first = await startConversation(
    page,
    "Check availability of Piranesi at Central branch",
  );
  const second = await openSecondTab(page);
  const stale = await delayControl(second.page);
  await second.page.getByRole("button", { name: "Stop conversation" }).click();
  const delayed = await stale.arrived;
  const old = delayed.request().postDataJSON();
  expect(old.expected_run_version).toEqual(expect.any(Number));
  await page.getByRole("button", { name: "Stop conversation" }).click();
  const command = page.waitForResponse(
    (r) =>
      r.url().endsWith("/control") &&
      r.request().method() === "POST" &&
      r.request().postDataJSON().action === "continue",
  );
  await page.getByRole("button", { name: "Continue conversation" }).click();
  const resumed = await command;
  expect(resumed.status()).toBe(200);
  const current = resumed.request().postDataJSON();
  expect(current.run_id).toBe(old.run_id);
  expect(current.expected_run_version).toBeGreaterThan(
    old.expected_run_version,
  );
  const conflict = second.page.waitForResponse(
    (r) => r.url().endsWith("/control") && r.status() === 409,
  );
  await delayed.continue();
  await conflict;
  for (const view of [first, second]) {
    await expect(view.primaryEvidence).toHaveAttribute(
      "href",
      /\/inventory\/central\/piranesi/,
    );
    await expect(view.questions).toHaveCount(1);
  }
});

test("steering a silently revised queue item requires reviewing the new wording", async ({
  page,
}) => {
  const first = await startConversation(
    page,
    "Check availability of Piranesi at Central branch",
  );
  const old = "Check West instead",
    updated = "Check North instead";
  await first.send(old);
  await expect(page.locator(".queue")).toContainText(old);
  await page.getByRole("button", { name: "Stop conversation" }).click();
  await expect(
    page.getByRole("button", { name: "Continue conversation" }),
  ).toBeVisible();
  const second = await openSecondTab(page);
  const stale = await delayControl(second.page);
  await second.page.getByRole("button", { name: "Steer now" }).click();
  const delayed = await stale.arrived;
  expect(delayed.request().postDataJSON().expected_queue_revision).toEqual(
    expect.any(Number),
  );
  await page.getByRole("button", { name: "Edit queued message" }).click();
  await expect(first.editor).toHaveValue(old);
  await first.send(updated);
  await expect(page.locator(".queue")).toContainText(updated);
  const conflict = second.page.waitForResponse(
    (r) => r.url().endsWith("/control") && r.status() === 409,
  );
  await delayed.continue();
  await conflict;
  await expect(second.page.locator(".queue")).toContainText(updated);
  await expect(
    second.page.getByRole("button", { name: "Continue conversation" }),
  ).toBeVisible();
  await expect(second.questions).toHaveCount(1);
  await second.page.getByRole("button", { name: "Steer now" }).click();
  await expect(second.questions.last()).toHaveText(updated);
  await expect(second.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/north\/piranesi/,
  );
});
