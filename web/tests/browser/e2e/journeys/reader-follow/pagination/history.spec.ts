import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { recordArrivals, settledArrivalCount } from "./motion/records";
import { seedMessages } from "./seed";

for (const language of ["en", "he"]) {
  test(`${language} real keyset history starts bounded, prepends at the visible anchor and loads an unloaded rail block`, async ({
    page,
  }) => {
    const workspace = new Workspace(page);
    await workspace.open();
    await workspace.newConversation();
    await workspace.send("Check availability of Piranesi");
    await expect(workspace.evidence.first()).toBeVisible();
    const id = new URL(page.url()).hash.split("/").at(-1)!;
    const acceptedAt = await page.locator('.transcriptSentTime[data-sender="user"]').getAttribute("datetime");
    seedMessages(id, 160, Date.parse(acceptedAt!));
    if (language === "he")
      await page.getByRole("button", { name: /Switch to Hebrew/ }).click();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await recordArrivals(page);
    await page.reload();
    const pane = page.locator(".transcript");
    await expect(page.locator(".question")).toHaveCount(20);
    await expect(pane.locator(".transcriptDay")).toHaveCount(1);
    await expect(page.locator(".turnMarks button")).toHaveCount(161);
    const queries: string[] = [];
    const pending = Promise.withResolvers<void>();
    let requested = false;
    await page.route("**/v1/threads/" + id + "/messages?*", async (route) => {
      queries.push(new URL(route.request().url()).search);
      const result = await route.fetch();
      if (!requested) {
        requested = true;
        await pending.promise;
      }
      await route.fulfill({ response: result });
    });
    await page.locator(".turnMarks button").last().focus();
    await expect(page.locator(".turnPreview p")).toContainText(
      "Paged answer 160.",
    );
    await page.locator(".turnMarks button").nth(1).focus();
    await expect(page.locator(".turnPreview")).toContainText("Paged request 1");
    expect(queries).toHaveLength(0);
    await page.keyboard.press("Escape");
    await pane.evaluate((element) => {
      element.scrollTop = 0;
    });
    await expect.poll(() => requested).toBe(true);
    const anchor = await page
      .locator(".question")
      .first()
      .evaluate((element) => ({
        key: element.getAttribute("data-turn-anchor"),
        top: element.getBoundingClientRect().top,
      }));
    pending.resolve();
    await expect(page.locator(".question")).toHaveCount(40);
    await expect(pane.locator(".transcriptDay")).toHaveCount(1);
    const same = page.locator(`[data-turn-anchor="${anchor.key}"]`);
    expect(
      Math.abs((await same.boundingBox())!.y - anchor.top),
    ).toBeLessThanOrEqual(1);
    await expect(
      page.locator(`[data-turn-anchor="page-user-${id}-1"]`),
    ).toHaveCount(0);
    const marker = page.locator(".turnMarks button").nth(1);
    await marker.focus();
    await marker.press("Enter");
    const target = page.locator(`[data-turn-anchor="page-user-${id}-1"]`);
    await expect(target).toBeVisible();
    await expect
      .poll(() =>
        queries.some((query) => query.includes(`around=page-user-${id}-1`)),
      )
      .toBe(true);
    await expect
      .poll(async () => {
        const box = await target.boundingBox(),
          parent = await pane.boundingBox();
        return Math.abs(box!.y - parent!.y - 20);
      })
      .toBeLessThanOrEqual(2);
    expect(queries.length).toBeLessThanOrEqual(3);
    expect(queries.every((query) => query.includes("limit=40"))).toBe(true);
    await expect(page.locator(".question")).toHaveCount(60);
    expect(await settledArrivalCount(page)).toBe(0);
    if (language === 'en') {
      await target.getByRole('button', { name: 'Edit message', exact: true }).click();
      await page.getByRole('textbox', { name: 'Edit your message', exact: true }).fill('Check availability of Piranesi at North branch');
      await page.getByRole('button', { name: 'Save and regenerate', exact: true }).click();
      await expect(page.locator('.question')).toHaveCount(2);
      await expect(page.locator('.turnMarks button')).toHaveCount(2);
      await expect(page.locator('[data-turn-anchor^="page-user-"]')).toHaveCount(0);
      await expect(page.locator('a[href*="/inventory/north/piranesi"]')).toBeVisible();
    }
  });
}
