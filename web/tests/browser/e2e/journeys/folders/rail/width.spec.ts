import { expect, test } from "../../../../../coverage/fixture";
import { historyFixture } from "./fixture";
for (const language of ["en", "he"])
  for (const compact of [false, true]) {
    test(`History width follows horizontal drag and keyboard then persists (${language}, ${compact})`, async ({
      page,
    }) => {
      await page.setViewportSize(
        compact ? { width: 390, height: 700 } : { width: 1280, height: 800 },
      );
      const cdp = compact ? await page.context().newCDPSession(page) : null;
      if (cdp) {
        await cdp.send("Emulation.setTouchEmulationEnabled", {
          enabled: true,
          maxTouchPoints: 1,
        });
      }
      const rail = await historyFixture(page, language);
      const divider = rail.locator(".historyWidthDivider");
      const sideBounds = (await rail.locator("aside.sidebar").boundingBox())!;
      const railBounds = (await rail.boundingBox())!;
      expect(
        Math.abs(
          language === "he"
            ? sideBounds.x - railBounds.x
            : sideBounds.x + sideBounds.width - railBounds.x - railBounds.width,
        ),
      ).toBeLessThanOrEqual(1);

      await expect(divider).toHaveCSS("width", compact ? "24px" : "10px");
      const before = (await rail.boundingBox())!.width;
      const bounds = (await divider.boundingBox())!;
      const sign = language === "he" ? -1 : 1;
      const x = bounds.x + bounds.width / 2,
        y = bounds.y + bounds.height / 2;
      if (cdp)
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x, y }],
        });
      else {
        await page.mouse.move(x, y);
        await page.mouse.down();
      }
      for (const delta of [10, 20, 35]) {
        if (cdp)
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: x + sign * delta, y }],
          });
        else await page.mouse.move(x + sign * delta, y);
        await expect
          .poll(async () => (await rail.boundingBox())!.width, {
            intervals: [0, 16, 32],
          })
          .toBeCloseTo(before + delta, 0);
      }
      if (cdp)
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      else await page.mouse.up();
      await divider.focus();
      await page.keyboard.press(language === "he" ? "ArrowRight" : "ArrowLeft");
      await expect
        .poll(async () => (await rail.boundingBox())!.width)
        .toBeCloseTo(before + 19, 0);
      const afterKeyboard = (await rail.boundingBox())!.width;
      expect(afterKeyboard).toBeLessThan(before + 35);
      await page.reload();
      if (compact) await page.locator(".historyToggle").click();
      await expect(rail).toHaveAttribute("data-open", "true");
      await expect
        .poll(async () => (await rail.boundingBox())!.width)
        .toBeCloseTo(afterKeyboard, 0);
    });
  }
