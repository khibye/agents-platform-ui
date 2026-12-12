import type { Locator } from "@playwright/test";
import { expect, test } from "../../../../../../coverage/fixture";
import { prepareCandidate } from "../../../../visual/reference/states";

async function expectAligned(marker: Locator) {
  await expect
    .poll(() =>
      marker.evaluate((element) => {
        const current = element
          .closest("nav")
          ?.querySelector('[aria-current="page"]');
        if (!current) return Infinity;
        const target = current.getBoundingClientRect();
        const surface = element.getBoundingClientRect();
        return Math.max(
          Math.abs(surface.x - target.x),
          Math.abs(surface.y - target.y),
          Math.abs(surface.width - target.width),
          Math.abs(surface.height - target.height),
        );
      }),
    )
    .toBeLessThan(1);
}

test("the Pages highlight retargets during rapid desktop navigation and aligns in RTL compact mode", async ({
  page,
}) => {
  await prepareCandidate(page, { language: "he", dark: true }, "desktop");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const nav = page.getByRole("navigation", { name: "דפים", exact: true });
  const marker = nav.locator(".railCurrent");
  await expect(marker).toHaveCount(1);
  await expectAligned(marker);
  await page.addStyleTag({
    content:
      '@media (min-width: 821px) { .railDestination[href$="/connections"] { width: 52px; } }',
  });

  const movement = await marker.evaluate(async (element) => {
    const nav = element.closest("nav")!;
    const nextFrame = () => new Promise(requestAnimationFrame);
    const active = () =>
      element
        .getAnimations()
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            animation.playState === "running",
        )
        .map((transition) => transition.transitionProperty);
    const visit = (path: string) =>
      nav.querySelector<HTMLAnchorElement>(`a[href$="${path}"]`)!.click();
    const start = element.getBoundingClientRect().y;
    const firstTarget = nav
      .querySelector('a[href$="/connections"]')!
      .getBoundingClientRect().y;
    visit("/connections");
    let inFlight = start;
    for (let frame = 0; frame < 12 && inFlight === start; frame++) {
      await nextFrame();
      inFlight = element.getBoundingClientRect().y;
    }
    const firstTransition = active();
    visit("/orchestration");
    await nextFrame();
    const retargeted = element.getBoundingClientRect().y;
    return { firstTransition, start, firstTarget, inFlight, retargeted };
  });
  expect(movement.firstTransition).toEqual(
    expect.arrayContaining(["transform", "width"]),
  );
  expect(movement.inFlight).toBeGreaterThan(movement.start);
  expect(movement.inFlight).toBeLessThan(movement.firstTarget);
  expect(Math.abs(movement.retargeted - movement.inFlight)).toBeLessThan(100);
  await expect(page).toHaveURL(/orchestration$/);
  await expectAligned(marker);

  await page.setViewportSize({ width: 390, height: 844 });
  const toggle = page.getByRole("button", { name: "דפים", exact: true });
  const menuIcon = toggle.locator(".railLauncherIcon svg").first();
  const closeIcon = toggle.locator(".railLauncherIcon svg").last();
  const frame = await toggle.boundingBox();
  await expect(menuIcon).toHaveCSS("opacity", "1");
  await expect(closeIcon).toHaveCSS("opacity", "0");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(menuIcon).toHaveCSS("opacity", "0");
  await expect(closeIcon).toHaveCSS("opacity", "1");
  await expectAligned(marker);
  expect(await toggle.boundingBox()).toEqual(frame);
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(menuIcon).toHaveCSS("opacity", "1");
  await expect(nav).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectAligned(marker);
});

test("the Pages highlight updates immediately with reduced motion and stays on the current page behind Preferences", async ({
  page,
}) => {
  await prepareCandidate(page, { language: "en", dark: false }, "desktop");
  const nav = page.getByRole("navigation", { name: "Pages", exact: true });
  const marker = nav.locator(".railCurrent");
  await nav.getByRole("link", { name: "Orchestration", exact: true }).click();
  await expectAligned(marker);
  await expect(marker).toHaveCSS("transition-property", "none");
  expect(
    await marker.evaluate((element) => element.getAnimations().length),
  ).toBe(0);
  await page.getByRole("button", { name: "Preferences", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Preferences" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Orchestration", exact: true })).toHaveAttribute("aria-current", "page");
  await expectAligned(marker);
});
