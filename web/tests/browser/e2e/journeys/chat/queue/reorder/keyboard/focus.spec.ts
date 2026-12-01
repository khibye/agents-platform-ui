import { expect, test } from "../../../../../../../coverage/fixture";
import { openQueue } from "../fixture";

for (const transfer of [false, true]) {
  test(`keyboard drop preserves ${transfer ? "transferred" : "source"} focus after acknowledgement`, async ({
    page,
  }) => {
    const { list } = await openQueue(page, 3);
    let release!: () => void;
    const barrier = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/v1/threads/*/queue", async (route) => {
      await barrier;
      await route.fallback();
    });
    const grip = list.locator(".queueGrip").first();
    await grip.press("Space");
    await page.keyboard.press("End");
    const request = page.waitForRequest("**/v1/threads/*/queue");
    await page.keyboard.press("Space");
    await request;
    const composer = page.getByRole("textbox").last();
    if (transfer) await composer.focus();
    release();
    await expect(list.getByRole("group").last()).toContainText(
      "Queued message 1",
    );
    await expect(
      transfer ? composer : list.locator(".queueGrip").last(),
    ).toBeFocused();
  });
}
