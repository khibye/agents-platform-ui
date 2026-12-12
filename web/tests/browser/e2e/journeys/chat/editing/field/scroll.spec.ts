import { expect, test } from "../../../../../../coverage/fixture";
import { documentKeys, openEditorThread } from "../fixture";

for (const language of ["en", "he"]) {
  test(`${language} the slim editing thumb, wheel, and keyboard share one textarea scroll position`, async ({
    page,
  }) => {
    await openEditorThread(page, language);
    await page.locator(".messageEditButton").click();
    const input = page.locator(".messageEditorField textarea");
    const line = language === "he" ? "בדיקה" : "Test";
    const track = page.locator(".messageEditorLine .overlayScrollbar");
    const thumb = track.locator(".overlayScrollThumb");
    const offset = () => input.evaluate((node) => node.scrollTop);
    await input.fill(Array(12).fill(line).join("\n"));
    await expect(track).toHaveCount(0);
    await input.fill(Array(42).fill(line).join("\n"));
    await expect(input).toHaveCSS("scrollbar-width", "none");
    await expect(track).toHaveCSS("width", "8px");
    await expect(thumb).toHaveCSS("width", "2px");
    await input.scrollIntoViewIfNeeded();
    await input.press(documentKeys.start);
    await expect.poll(offset).toBe(0);
    await input.hover();
    await page.mouse.wheel(0, 100);
    await expect.poll(offset).toBeGreaterThan(0);
    await input.press(documentKeys.end);
    await expect
      .poll(() =>
        input.evaluate(
          (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
        ),
      )
      .toBeLessThanOrEqual(1);
    await thumb.hover();
    const box = (await thumb.boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(box.x + 1, box.y - 50, { steps: 6 });
    await page.mouse.up();
    await expect
      .poll(() =>
        input.evaluate(
          (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
        ),
      )
      .toBeGreaterThan(40);
    await expect(input).toBeFocused();
    await input.fill(line);
    await expect(track).toHaveCount(0);
    await expect.poll(offset).toBe(0);
  });
}
