import { expect, test } from "../../../../../coverage/fixture";
import { recordArrivals, settledArrivalCount } from "./motion/records";
import { Workspace } from "../../../support/workspace";

for (const reduced of [false, true]) {
  test(`first saved send settles into place without long-draft overlap (reduced=${reduced})`, async ({
    page,
  }) => {
    await page.emulateMedia({
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    await recordArrivals(page);
    const workspace = new Workspace(page);
    await workspace.open();
    await workspace.newConversation();
    const prompt = "Check the available books.\n".repeat(45);
    await workspace.send(prompt);
    await expect(page.locator(".question")).toContainText(
      "Check the available books.",
    );
    const samples = await page.evaluate(async () => {
      const samples = [];
      for (let frame = 0; frame < 20; frame++) {
        const pane = document.querySelector(".transcript")!;
        const question = document
          .querySelector(".question")!
          .getBoundingClientRect();
        const dock = document.querySelector(".dock")!.getBoundingClientRect();
        samples.push({
          overlap: question.bottom - dock.top,
          gap: pane.scrollHeight - pane.clientHeight - pane.scrollTop,
        });
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      return samples;
    });
    expect(await settledArrivalCount(page)).toBe(reduced ? 0 : 1);
    expect(
      Math.max(...samples.map((sample) => sample.overlap)),
    ).toBeLessThanOrEqual(0);
    expect(
      Math.max(...samples.map((sample) => sample.gap)),
    ).toBeLessThanOrEqual(2);
    await expect(page.locator(".historyItem.current .historyChatAge")).toHaveText("0m");
  });
}

test("opening a first send acknowledged after leaving the draft does not replay arrival", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await recordArrivals(page);
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  const prompt = "Check Piranesi at West after leaving the draft";
  const requested = Promise.withResolvers<void>();
  const deliver = Promise.withResolvers<void>();
  await page.route("**/v1/chat/completions", async (route) => {
    requested.resolve();
    await deliver.promise;
    await route.continue();
  });
  await workspace.send(prompt);
  await requested.promise;
  try {
    await page.getByRole("link", { name: "Workspace", exact: true }).click();
    await expect(page.locator(".workspaceOverview")).toBeVisible();
  } finally {
    deliver.resolve();
  }
  await page.locator(".resumeRow").filter({ hasText: prompt }).first().click();
  await expect(workspace.questions).toHaveText([prompt]);
  await expect(workspace.primaryEvidence).toBeVisible();
  await expect(page.locator(".historyItem.current .historyChatAge")).toHaveText("0m");
  expect(await settledArrivalCount(page)).toBe(0);
});
