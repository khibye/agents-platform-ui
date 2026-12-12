import { expect, test } from "../../../../../../coverage/fixture";
import { writeFile } from "node:fs/promises";
import { openEditorThread } from "../fixture";
import {
  checkAccessibility,
  installAuditEngine,
} from "../../../../accessibility/audit/check";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  bypassCSP: true,
});

for (const language of ["en", "he"]) {
  test(`${language} mobile editing has clear touch targets and accessible controls`, async ({
    page,
  }, info) => {
    await openEditorThread(page, language);
    const action = page.getByRole("button", {
      name: language === "he" ? "עריכת הודעה" : "Edit message",
      exact: true,
    });
    const frames = await page.evaluate(async () => {
      const samples = [];
      for (let frame = 0; frame < 20; frame++) {
        const button = document.querySelector(".messageEditButton")!;
        const question = document.querySelector(".question")!;
        const bounds = button.getBoundingClientRect();
        const next = document
          .querySelector(".assistantResponse")!
          .getBoundingClientRect();
        samples.push({
          width: bounds.width,
          height: bounds.height,
          gap: next.top - bounds.bottom,
          margin: getComputedStyle(question).marginBottom,
        });
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
      }
      return samples;
    });
    const measurements = info.outputPath(
      "touch-target-frame-measurements.json",
    );
    await writeFile(measurements, JSON.stringify(frames));
    await info.attach("touch-target-frame-measurements.json", {
      path: measurements,
      contentType: "application/json",
    });
    for (const bounds of frames) {
      expect(bounds.width).toBeGreaterThanOrEqual(44);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
      expect(bounds.gap).toBeGreaterThanOrEqual(0);
    }
    const type = await page.locator(".question").evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.fontFamily, style.fontSize, style.lineHeight];
    });
    await action.tap();
    const field = page.locator(".messageEditor textarea");
    await field.fill("שורה ראשונה\nA second line");
    expect(
      await field.evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.fontFamily, style.fontSize, style.lineHeight];
      }),
    ).toEqual(type);
    for (const button of await page
      .locator(".messageEditActions button, .messageCancelButton")
      .all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await installAuditEngine(page);
    await checkAccessibility(page, language + " inline message editor", info);
  });
}
