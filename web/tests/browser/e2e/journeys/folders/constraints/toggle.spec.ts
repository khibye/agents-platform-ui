import { expect, test } from "../../../../../coverage/fixture";
import { historyFixture } from "../rail/fixture";
for (const language of ["en", "he"])
  for (const compact of [false, true]) {
    test(`History opens and closes from the same physical point (${language}, ${compact})`, async ({
      page,
    }) => {
      await page.setViewportSize(
        compact ? { width: 390, height: 700 } : { width: 1280, height: 800 },
      );
      const cdp = compact ? await page.context().newCDPSession(page) : null;
      if (cdp)
        await cdp.send("Emulation.setTouchEmulationEnabled", {
          enabled: true,
          maxTouchPoints: 1,
        });
      const rail = await historyFixture(
        page,
        language,
        language === "he" ? "dark" : "light",
      );
      const toggle = page.locator(".historyToggle");
      const before = (await toggle.boundingBox())!;
      const x = before.x + before.width / 2,
        y = before.y + before.height / 2;
      for (const expected of ["false", "true", "false", "true"]) {
        if (cdp) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x, y }],
          });
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
        } else await page.mouse.click(x, y);
        await expect(rail).toHaveAttribute("data-open", expected);
        expect(await toggle.boundingBox()).toEqual(before);
      }
      await toggle.focus();
      await page.keyboard.press("Enter");
      await expect(rail).toHaveAttribute("data-open", "false");
      expect(await toggle.boundingBox()).toEqual(before);
    });
  }
