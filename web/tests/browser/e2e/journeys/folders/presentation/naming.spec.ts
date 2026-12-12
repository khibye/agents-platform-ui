import { expect, test } from "../../../../../coverage/fixture";
import { capture, cases, nestedHistory } from "./fixture";
import {
  installAuditEngine,
  checkAccessibility,
} from "../../../accessibility/audit/check";
for (const { language, appearance, touch, name, options } of cases) {
  test.describe(name, () => {
    test.use({ ...options, bypassCSP: true });
    test("new folder naming stays in the History row rhythm", async ({
      page,
    }, info) => {
      await nestedHistory(page, language, appearance);
      const normal = page.locator('.folderToggle[data-folder-id="level-0"]');
      const baseline = await normal.boundingBox();
      const trigger = page.locator(".newFolderTrigger");
      if (touch) await trigger.tap();
      else await trigger.click();
      const form = page.locator(".folderNameForm");
      const field = form.getByRole("textbox");
      await expect(field).toBeFocused();
      expect(
        await form.evaluate(
          (element) => getComputedStyle(element).backgroundColor,
        ),
      ).toBe("rgba(0, 0, 0, 0)");
      expect((await form.boundingBox())!.height).toBeLessThanOrEqual(
        baseline!.height + 2,
      );
      expect(
        await field.evaluate((element) => getComputedStyle(element).fontSize),
      ).toBe(
        await normal.evaluate((element) => getComputedStyle(element).fontSize),
      );
      expect(
        await form
          .locator(".folderNameMark")
          .evaluate((element) => getComputedStyle(element).color),
      ).toBe(
        await normal
          .locator("svg")
          .last()
          .evaluate((element) => getComputedStyle(element).color),
      );
      if (touch)
        for (const action of await form.getByRole("button").all()) {
          const box = await action.boundingBox();
          expect(box!.width).toBeGreaterThanOrEqual(44);
          expect(box!.height).toBeGreaterThanOrEqual(44);
        }
      await expect(form).toHaveCSS("box-shadow", "none");
      await expect(form).toHaveCSS("border-top-width", "0px");
      const mark = (await form.locator(".folderNameMark").boundingBox())!;
      const folder = (await normal.locator("svg").last().boundingBox())!;
      expect(Math.abs(mark.x - folder.x)).toBeLessThanOrEqual(1);
      await field.fill(language === "he" ? "חומרי מחקר" : "Research material");
      await installAuditEngine(page);
      await checkAccessibility(page, "inline folder naming", info);
      await capture(page, `naming-${name}`);
      await field.dispatchEvent("keydown", { key: "Escape", keyCode: 229 });
      await expect(field).toBeFocused();
      await field.press("Escape");
      await expect(form).toHaveCount(0);
      await expect(page.locator(".newFolderTrigger")).toBeFocused();
    });
  });
}
