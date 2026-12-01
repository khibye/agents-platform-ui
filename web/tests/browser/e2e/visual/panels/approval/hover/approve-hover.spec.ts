import { expect, test } from "../../../../../../coverage/fixture";
import {
  review,
  showCandidate,
  snapshot,
} from "../../../../support/control-snapshot";
import { paintedContrast } from "./contrast";

for (const appearance of ["light", "dark"]) {
  test(`Approve stays legible through hover entry and exit in ${appearance} mode`, async ({
    page,
  }) => {
    const action = {
      name: "reserve_book",
      args: { quantity: 1 },
      description: "Reserve a book",
    };
    await showCandidate(page, snapshot("approval", review([action])), {
      language: "en",
      appearance,
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const button = page.getByRole("button", { name: "Approve", exact: true });
    await expect(button).toBeVisible();
    await page.mouse.move(0, 0);
    for (const event of ["pointerenter", "pointerleave"] as const) {
      await button.evaluate((el, event) => {
        el.addEventListener(
          event,
          () => {
            for (const animation of el.getAnimations()) animation.pause();
          },
          { once: true },
        );
      }, event);
      if (event === "pointerenter") await button.hover();
      else await page.mouse.move(0, 0);

      for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
        await button.evaluate((el, fraction) => {
          for (const animation of el.getAnimations()) {
            const duration = Number(
              animation.effect!.getComputedTiming().duration,
            );
            animation.currentTime = fraction * duration;
          }
        }, fraction);
        expect(
          await paintedContrast(button),
          event + " at " + fraction,
        ).toBeGreaterThanOrEqual(4.5);
      }
      await button.evaluate((el) =>
        el.getAnimations().forEach((animation) => animation.finish()),
      );
    }
  });
}
