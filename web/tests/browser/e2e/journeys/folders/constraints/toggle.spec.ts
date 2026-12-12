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
      await expect(page.locator(".globalbar .historyToggle")).toHaveCount(0);
      await expect(toggle).toHaveAttribute("aria-controls", "workspace-history");
      const before = (await toggle.boundingBox())!;
      const x = before.x + before.width / 2,
        y = before.y + before.height / 2;
      const historyTitle = rail.locator(".historyHeading > span").first();
      const chatTitle = page.locator(".chatShell .pageHeading strong");
      const expectBeside = async (title: typeof historyTitle) => {
        await expect(title).toBeVisible();
        await expect.poll(async () => {
          const bounds = (await title.boundingBox())!;
          const gap = language === "he"
            ? before.x - bounds.x - bounds.width
            : bounds.x - before.x - before.width;
          return gap >= 0 && gap <= 24 &&
            Math.abs(bounds.y + bounds.height / 2 - y) <= 5;
        }).toBe(true);
      };

      await expectBeside(historyTitle);
      const heading = (await rail.locator(".historyHeading").boundingBox())!;
      const folders = (await rail.locator(".historySectionHeading").first().boundingBox())!;
      const sectionGap = folders.y - (heading.y + heading.height);
      expect(sectionGap).toBeGreaterThanOrEqual(0);
      expect(sectionGap).toBeLessThanOrEqual(10);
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
        await expect(toggle).toHaveAttribute("aria-expanded", expected);
        await expectBeside(expected === "true" ? historyTitle : chatTitle);
        expect(await toggle.boundingBox()).toEqual(before);
      }
      await toggle.focus();
      await page.keyboard.press("Enter");
      await expect(rail).toHaveAttribute("data-open", "false");
      await expect(toggle).toBeFocused();
      await expectBeside(chatTitle);
      expect(await toggle.boundingBox()).toEqual(before);
    });
  }
