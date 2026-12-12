import { expect, test } from "../../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../../support/control-snapshot";
import {
  deliver,
  holdReply,
} from "../../../reader-follow/pending/arrival/stream";

for (const language of ["en", "he"]) {
  test(`History turns the working ring into one brief check after the final response (${language})`, async ({
    page,
  }) => {
    const he = language === "he";
    await holdReply(page);
    await showCandidate(page, snapshot("running", null), {
      language,
      appearance: he ? "dark" : "light",
    });
    await page.waitForFunction(
      () => typeof window.emitActivityEvent === "function",
    );
    if (!he) await page.emulateMedia({ reducedMotion: "no-preference" });
    const row = page.locator('[data-history-chat="control-fixture"]');
    const button = row.locator(".thread");
    const menu = row.locator(".conversationMenu");
    const working = row.locator(".historyWorking");
    const done = row.locator(".historyCompleted");
    await expect(button).toHaveAccessibleDescription(
      he ? "התשובה בהכנה" : "Answer in progress",
    );
    await expect(working.locator(".historyRing")).toHaveCSS(
      "animation-name",
      he ? "none" : "historyProgress",
    );
    const before = await menu.boundingBox();
    const slot = await working.boundingBox();
    await deliver(page, "delta", "Starting");
    await expect(page.locator(".streamingAnswer")).toHaveText("Starting");
    await expect(done).toHaveCount(0);
    await deliver(page, "final", "Ready");
    await expect(done).toBeVisible();
    await expect(button).toHaveAccessibleDescription(
      he ? "התשובה מוכנה" : "Response ready",
    );
    await expect(done.locator(":scope > path")).toHaveCSS(
      "animation-name",
      he ? "none" : "historyCheck, historyRingExit",
    );
    expect(await done.boundingBox()).toEqual(slot);
    expect(await menu.boundingBox()).toEqual(before);
    await expect(done).toHaveCount(0);
    await expect(button).toHaveAccessibleDescription("");
    expect(await menu.boundingBox()).toEqual(before);
    await deliver(page, "final", "Replayed");
    await expect(done).toHaveCount(0);
  });
}
