import { expect, test } from "../../../../../coverage/fixture";
import { capacityFixture } from "./fixture";
for (const language of ["en", "he"])
  for (const appearance of ["light", "dark"]) {
    test(`History caps section height at content and uses quiet overlay scrollbars (${language}, ${appearance})`, async ({
      page,
    }, info) => {
      const sidebar = await capacityFixture(page, language, appearance);
      const folder = sidebar.locator('[data-section="folders"]');
      const maximum = await folder
        .locator(".historySectionContent")
        .evaluate((element) => element.getBoundingClientRect().height + 32);
      const before = (await folder.boundingBox())!.height;
      expect(before).toBeLessThanOrEqual(maximum + 1);
      const separator = sidebar.locator(".historySectionSeparator").first();
      const box = (await separator.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(
        box.x + box.width / 2,
        box.y + box.height / 2 + 300,
        { steps: 8 },
      );
      await page.mouse.up();
      expect((await folder.boundingBox())!.height).toBeLessThanOrEqual(
        maximum + 1,
      );
      await separator.focus();
      await page.keyboard.press("End");
      expect((await folder.boundingBox())!.height).toBeLessThanOrEqual(
        maximum + 1,
      );
      const archived = sidebar.locator('[data-section="archived"]');
      await archived.locator(".historySectionHeading").click();
      await sidebar
        .locator(".historySections")
        .evaluate((element) =>
          Promise.all(
            element
              .getAnimations()
              .map((animation) => animation.finished.catch(() => {})),
          ),
        );
      const viewport = archived.locator(".historySectionBody");
      await viewport.hover();
      const thumb = archived.locator(".overlayScrollThumb");
      await expect(thumb).toBeVisible();
      expect((await thumb.boundingBox())!.width).toBeLessThanOrEqual(2.5);
      await expect(viewport).toHaveCSS("scrollbar-width", "none");
      await viewport.focus();
      await page.keyboard.press("End");
      await expect
        .poll(() => viewport.evaluate((element) => element.scrollTop))
        .toBeGreaterThan(0);
      const restore = archived.locator("button.thread").last();
      await restore.hover();
      await expect(page.getByRole("tooltip")).toHaveText(
        language === "en" ? "Restore" : "שחזור",
      );
      await viewport.hover();
      await info.attach(`overlay-${language}-${appearance}`, {
        body: await sidebar.screenshot(),
        contentType: "image/png",
      });
    });
  }

for (const language of ["en", "he"]) {
  test(`History scrollbar stays outside rows and More hit targets (${language})`, async ({ page }) => {
    const sidebar = await capacityFixture(page, language, "dark", true);
    const chats = sidebar.locator('[data-section="conversations"]');
    const row = chats.locator(".historyItem").first();
    await row.hover();
    const track = chats.locator(".overlayScrollbar");
    await expect(track).toBeVisible();
    const rowBox = (await row.boundingBox())!;
    const trackBox = (await track.boundingBox())!;
    const gap = language === "he"
      ? rowBox.x - trackBox.x - trackBox.width
      : trackBox.x - rowBox.x - rowBox.width;
    expect(gap).toBeGreaterThanOrEqual(1);

    const more = row.locator(".conversationMenu");
    await expect(more).toHaveCSS("opacity", "1");
    await more.click();
    await expect(page.getByRole("menu")).toBeVisible();
  });
}
