import { expect, test } from "../../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../../support/control-snapshot";

for (const language of ["en", "he"]) {
  test(`rejected activity crossfades both ways without moving or replacing its control (${language})`, async ({
    page,
  }) => {
    const he = language === "he";
    await page.setViewportSize({ width: he ? 390 : 1280, height: 844 });
    const answer = {
      id: "answer",
      role: "assistant",
      content: "Reservation declined.",
      receipts: [{ at: 0, tool: "reserve_book", outcome: "rejected" }],
    };
    await showCandidate(
      page,
      { ...snapshot("stopped", null), queue: [], messages: [answer] },
      {
        language,
        appearance: he ? "dark" : "light",
      },
    );
    const toggle = page.locator(".activityToggle");
    const active = toggle.locator('.decisionLabel > [aria-hidden="false"]');
    const rejected = he ? "פעולה נדחתה" : "Action rejected";
    const activity = he ? "פעילות הצ׳ייסר" : "Run activity";
    await expect(active).toHaveText(rejected);
    await toggle.focus();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => document.fonts.ready);
    const initial = (await toggle.boundingBox())!;
    const id = await toggle.getAttribute("aria-controls");
    for (const open of [true, false]) {
      const frames = await toggle.evaluate(
        async (button: HTMLButtonElement) => {
          const faces = Array.from(
            button.querySelectorAll(".decisionLabel > span"),
          );
          const frames = [];
          const start = performance.now();
          button.click();
          do {
            await new Promise(requestAnimationFrame);
            const { width, x } = button.getBoundingClientRect();
            frames.push({
              width,
              x,
              focused: document.activeElement === button,
              opacities: faces.map((face) =>
                Number(getComputedStyle(face).opacity),
              ),
            });
          } while (performance.now() - start < 350);
          return frames;
        },
      );
      for (const index of [0, 1])
        expect(
          frames.some(
            ({ opacities }) => opacities[index] > 0 && opacities[index] < 1,
          ),
        ).toBe(true);
      expect(
        frames.every(
          (frame) =>
            frame.focused &&
            frame.width === initial.width &&
            Math.abs(frame.x - initial.x) < 1,
        ),
      ).toBe(true);
      await expect(toggle).toHaveAttribute("aria-expanded", String(open));
      await expect(toggle).toHaveAttribute("aria-controls", id!);
      await expect(active).toHaveText(open ? activity : rejected);
      await expect(active).toHaveCSS("opacity", "1");
      await expect(page.locator(".activityDecision")).toHaveCount(open ? 1 : 0);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await toggle.press("Enter");
    await expect(active).toHaveText(activity);
    await expect(toggle).toHaveAccessibleName(activity);
    await expect(toggle).toBeFocused();
    expect(
      await active.evaluate((element) => element.getAnimations().length),
    ).toBe(0);
    await toggle.press("Space");
    await expect(active).toHaveText(rejected);
    await expect(toggle).toBeFocused();
  });
}
