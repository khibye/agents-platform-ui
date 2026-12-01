import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { showCandidate, snapshot } from "../../../support/control-snapshot";

for (const count of [2, 55]) {
  test(`opening the latest unanswered activity reveals all that fits for ${count} records`, async ({
    page,
  }) => {
    const thread = snapshot("running", null);
    const progress = Array.from(
      { length: count },
      (_, i) => `Checking branch ${i + 1}`,
    );
    await page.route("**/v1/threads/*/events?*", () => {});
    await showCandidate(page, { ...thread, run: { ...thread.run, progress } });
    if (count > 2) await page.emulateMedia({ reducedMotion: "no-preference" });
    const toggle = page.getByRole("button", { name: "Run activity" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.locator(".activityDisclosure").evaluate(async (region) => {
      await new Promise(requestAnimationFrame);
      await Promise.all(
        region.getAnimations().map((animation) => animation.finished),
      );
      await new Promise(requestAnimationFrame);
    });
    const geometry = () =>
      toggle.evaluate((button) => {
        const pane = button.closest(".transcript")!;
        return {
          room:
            button.getBoundingClientRect().top -
            pane.getBoundingClientRect().top,
          gap: pane.scrollHeight - pane.scrollTop - pane.clientHeight,
        };
      });
    await expect
      .poll(async () => {
        const { room, gap } = await geometry();
        return room >= 0 && (gap < 2 || room <= 21);
      })
      .toBe(true);
    await expect(
      page.getByRole("button", { name: "Jump to latest" }),
    ).toHaveCount(0);
    if (count > 2) {
      await expect.poll(async () => (await geometry()).gap).toBeGreaterThan(40);
      await toggle.hover();
      await page.mouse.wheel(0, 250);
      await expect.poll(async () => (await geometry()).room).toBeLessThan(0);
    }
  });
}

test("a short expanded live activity keeps following when the answer arrives", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await workspace.send("Check Piranesi at West branch");
  const response = page.locator(".assistantResponse[data-awaiting-answer]");
  const activity = response.getByRole("button", { name: "Run activity" });
  await activity.click();
  await expect(workspace.primaryEvidence).toHaveAttribute(
    "href",
    /inventory\/west/,
  );
  await expect(page.locator("[data-awaiting-answer]")).toHaveCount(0);
  await expect
    .poll(() =>
      page
        .locator(".transcript")
        .evaluate(
          (pane) => pane.scrollHeight - pane.scrollTop - pane.clientHeight,
        ),
    )
    .toBeLessThanOrEqual(2);
});
