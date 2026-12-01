import { mkdirSync } from "node:fs";
import { expect, test } from "../../../../coverage/fixture";
import { repositoryPath } from "../../../paths";
import {
  checkAccessibility,
  installAuditEngine,
} from "../../accessibility/audit/check";
import { showCandidate, snapshot } from "../../support/control-snapshot";

test.use({ bypassCSP: true });

for (const mode of [
  { language: "en", appearance: "light", width: 1280 },
  { language: "he", appearance: "dark", width: 390 },
]) {
  test(`queued follow-ups in ${mode.language} at ${mode.width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: mode.width, height: 800 });
    const thread = snapshot("stopped", null);
    const text =
      mode.language === "he"
        ? "אפשר לבדוק גם אם יש עותק בכריכה קשה בסניף הצפוני ולשמור אותו לאיסוף מחר?"
        : "Check whether the North branch can hold a hardcover copy for pickup tomorrow.";
    const messages = thread.queue.map((item, i) =>
      i === 1 ? { ...item, text } : item,
    );
    await showCandidate(
      page,
      { ...thread, queue: messages },
      {
        language: mode.language,
        appearance: mode.appearance,
      },
    );
    const tray = page.locator(".queueFrame");
    const rows = tray.getByRole("group");
    await expect(rows).toHaveCount(thread.queue.length);
    await expect(rows.first().locator(".queueGrip")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      mode.language === "he" ? "rtl" : "ltr",
    );
    const frame = (await tray.boundingBox())!;
    const composer = (await page.locator(".dock .writingDesk").boundingBox())!;
    const leftInset = frame.x - composer.x;
    const rightInset = composer.x + composer.width - frame.x - frame.width;
    expect(leftInset).toBeGreaterThanOrEqual(mode.width === 390 ? 9 : 16);
    expect(Math.abs(leftInset - rightInset)).toBeLessThanOrEqual(1);
    await installAuditEngine(page);
    await checkAccessibility(page, "queued-follow-ups", info);
    await rows.nth(1).hover();
    const message = rows.nth(1).getByText(text, { exact: true });
    const geometry = await message.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(node);
      const row = node.closest('[role="group"]')!;
      const controls = Array.from(row.querySelectorAll("button"), (button) =>
        button.getBoundingClientRect(),
      );
      const overlaps = controls.some(
        (control) =>
          Math.min(box.right, control.right) >
            Math.max(box.left, control.left) &&
          Math.min(box.bottom, control.bottom) > Math.max(box.top, control.top),
      );
      return {
        overlaps,
        lines: new Set(Array.from(range.getClientRects(), (part) => part.top))
          .size,
      };
    });
    expect(geometry.overlaps).toBe(false);
    if (mode.width === 390) expect(geometry.lines).toBeGreaterThan(1);
    const folder = repositoryPath(".artifacts/queue-redesign");
    mkdirSync(folder, { recursive: true });
    await page.locator(".dock").screenshot({
      path: folder + "/" + mode.language + "-" + mode.width + ".png",
    });
  });
}
