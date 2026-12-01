import { mkdirSync } from "node:fs";
import { repositoryPath } from "../../../../paths";
import { expect, test } from "../../../../../coverage/fixture";
import {
  installAuditEngine,
  checkAccessibility,
} from "../../../accessibility/audit/check";
import { openResponse } from "./response";

test.use({ bypassCSP: true });

for (const mode of [
  { language: "en", appearance: "light", width: 1280, height: 800 },
  { language: "he", appearance: "dark", width: 1024, height: 700 },
  { language: "he", appearance: "dark", width: 390, height: 740 },
]) {
  test(`unresolved reading sheet in ${mode.language} at ${mode.width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: mode.width, height: mode.height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openResponse(page, mode);
    const trigger = page.locator(".unresolvedTrigger");
    await trigger.click();
    const dialog = page.getByRole("dialog");
    const box = await dialog.boundingBox();
    expect(box).toBeTruthy();
    if (mode.width < 600) {
      expect(box!.y + box!.height).toBeGreaterThan(mode.height - 18);
      expect(box!.y).toBeGreaterThan(80);
    } else if (mode.language === "he") {
      expect(box!.x).toBeLessThan(40);
    } else {
      expect(box!.x + box!.width).toBeGreaterThan(mode.width - 40);
    }
    await installAuditEngine(page);
    await checkAccessibility(page, "unresolved-reading-sheet", info);
    mkdirSync(repositoryPath(".artifacts/response-tools"), { recursive: true });
    await page.screenshot({
      path: repositoryPath(
        `.artifacts/response-tools/details-${mode.language}-${mode.width}.png`,
      ),
    });
    const points = dialog.locator("dl");
    await points.focus();
    await points.press("End");
    await expect(dialog.locator("dd").last()).toBeInViewport();
    await expect(dialog.locator(".readingClose")).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });
}
