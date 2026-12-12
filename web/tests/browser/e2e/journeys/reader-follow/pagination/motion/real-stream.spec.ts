import { writeFile } from "node:fs/promises";
import { expect, test } from "../../../../../../coverage/fixture";
import { Workspace } from "../../../../support/workspace";
import { expectVisibleArrivals, steerThenResume } from "./delivery";
import { arrivalCount, recordArrivals, settledArrivalCount } from "./records";

test.afterEach(async ({ page }, info) => {
  if (info.status === "passed") return;
  const records = await page.evaluate(() => window.arrivalFrames);
  if (!records?.length) return;
  await writeFile(
    info.outputPath("arrival-frames.json"),
    JSON.stringify(records, null, 2),
  );
});

for (const language of ["en", "he"]) {
  test(`${language} real streamed first, regular, steered and queued messages visibly arrive once`, async ({
    page,
  }, info) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await recordArrivals(page);
    const chat = new Workspace(page);
    await chat.open();
    await chat.newConversation();
    if (language === "he") {
      await page.getByRole("button", { name: /Switch to Hebrew/ }).click();
      await page
        .getByRole("button", { name: "שינוי מראה", exact: true })
        .click();
    }
    await chat.send("Check availability of Piranesi at Central branch");
    await expect.poll(() => arrivalCount(page)).toBe(1);
    await page.screenshot({ path: info.outputPath("first-arrival.png") });
    await expect(chat.primaryEvidence).toBeVisible();
    const edit = page.locator(".question").first().getByRole("button");
    await expect(edit).toHaveText("");
    expect(await edit.getAttribute("data-hint")).toBe(
      await edit.getAttribute("aria-label"),
    );
    await chat.send(
      "Check availability of Piranesi at West branch.\n".repeat(16),
    );
    await expect.poll(() => arrivalCount(page)).toBe(2);
    await page.screenshot({ path: info.outputPath("regular-arrival.png") });
    await steerThenResume(chat, language);
    const records = await page.evaluate(() => window.arrivalFrames);
    await writeFile(
      info.outputPath("arrival-frames.json"),
      JSON.stringify(records, null, 2),
    );
    expectVisibleArrivals(records);
    await page.reload();
    await expect(page.locator(".question")).toHaveCount(4);
    expect(await settledArrivalCount(page)).toBe(0);
  });
}
