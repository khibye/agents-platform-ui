import { expect, type Locator } from "@playwright/test";

// The section viewport can use the former account footer space, even when
// individual short lists stop at their intrinsic heights.
export async function checkHistoryBounds(sidebar: Locator) {
  await expect(sidebar.locator(".sidefoot")).toHaveCount(0);
  await expect(sidebar.locator(".historySections")).toBeInViewport({
    ratio: 1,
  });
  await expect(
    sidebar.locator('[data-section="archived"] .historySectionHeading'),
  ).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() =>
      sidebar.evaluate((rail) => {
        const sections = rail.querySelector(".historySections")!;
        const availableEnd =
          rail.getBoundingClientRect().bottom -
          parseFloat(getComputedStyle(rail).paddingBottom);
        return Math.abs(availableEnd - sections.getBoundingClientRect().bottom);
      }),
    )
    .toBeLessThanOrEqual(1);
}
