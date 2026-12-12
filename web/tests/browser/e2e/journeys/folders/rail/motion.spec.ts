import { expect, test } from "../../../../../coverage/fixture";
import { historyFixture } from "./fixture";
for (const reduced of [false, true]) {
  test(`section and sidebar motion keeps fixed text width and reverses naturally (${reduced})`, async ({
    page,
  }) => {
    await page.emulateMedia({
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    const rail = await historyFixture(page);
    const grid = rail.locator(".historySections");
    const headings = rail.locator(".historySectionHeading");
    for (const heading of await headings.all())
      if ((await heading.getAttribute("aria-expanded")) === "true")
        await heading.click();
    await headings.nth(1).click();
    const animated = await grid.evaluate((element) =>
      element
        .getAnimations()
        .some(
          (animation) =>
            animation.id === "history-sections" &&
            animation.playState === "running",
        ),
    );
    expect(animated).toBe(!reduced);
    await headings.nth(0).press("Enter");
    await expect(headings.nth(0)).toHaveAttribute("aria-expanded", "true");
    const noOverlap = await rail
      .locator(".historySection")
      .evaluateAll((sections) =>
        sections.every((section) => {
          const body = section.querySelector(
            ".historySectionBody",
          ) as HTMLElement;
          return (
            body.hidden ||
            body.getBoundingClientRect().bottom <=
              section.getBoundingClientRect().bottom + 1
          );
        }),
      );
    expect(noOverlap).toBe(true);
    const initial = (await rail.boundingBox())!.width;
    const side = rail.locator("aside.sidebar");
    await page.locator(".historyToggle").click();
    const closing = (await rail.boundingBox())!.width;
    if (!reduced) {
      expect(closing).toBeGreaterThan(0);
      expect((await side.boundingBox())!.width).toBeCloseTo(initial - 6, 0);
    }
    await page.locator(".historyToggle").click();
    await expect(rail).toHaveAttribute("data-open", "true");
    await expect
      .poll(async () => (await rail.boundingBox())!.width)
      .toBeCloseTo(initial, 0);
    const icons = await rail
      .locator(".historyHeading button")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute("aria-label")),
      );
    expect(icons.indexOf("New chat")).toBeLessThan(icons.indexOf("New folder"));
  });
}

for (const appearance of ["light", "dark"]) {
  test(`Selecting a hovered History row settles in one color (${appearance})`, async ({ page }) => {
    const rail = await historyFixture(page, "en", appearance, true);
    const title = page.getByRole("button", { name: "Another chat", exact: true });
    const row = rail.locator(".historyItem").filter({ has: title });
    await title.hover();
    await expect.poll(() => row.evaluate(el => getComputedStyle(el).backgroundColor))
      .not.toBe("rgba(0, 0, 0, 0)");
    await title.click();
    await expect(title).toHaveAttribute("aria-current", "page");
    const selected = await row.evaluate(async el => {
      await Promise.all(el.getAnimations().map(animation => animation.finished));
      return getComputedStyle(el).backgroundColor;
    });
    await expect(row).toHaveCSS("background-image", "none");
    expect(await row.evaluate(el => getComputedStyle(el, "::before").content)).toBe("none");
    await rail.locator(".historyHeading").hover();
    await expect(row).toHaveCSS("background-color", selected);
    expect(await row.evaluate(el => el.getAnimations().length)).toBe(0);
  });

  test(`History row and More hover remain quiet with stable hit areas (${appearance})`, async ({
    page,
  }) => {
    const rail = await historyFixture(page, "en", appearance);
    for (const heading of await rail.locator(".historySectionHeading").all()) {
      const headingBox = await heading.boundingBox();
      await heading.hover();
      await expect(heading).toHaveCSS("background-color", /\/ 0\.11\)$/);
      await expect(heading).toHaveCSS("border-radius", "6px");
      await expect(heading.locator("svg")).toHaveCSS("stroke-width", "2px");
      expect(await heading.boundingBox()).toEqual(headingBox);
    }
    const row = rail.locator(".historyItem").first();
    const menu = row.locator(".conversationMenu");
    await row.hover();
    const before = await menu.boundingBox();
    const transform = await menu.evaluate(
      (element) => getComputedStyle(element).transform,
    );
    await menu.hover();
    await expect(menu).toHaveCSS("border-radius", "8px");
    await expect(row).toHaveCSS("border-radius", "6px");
    expect(await menu.boundingBox()).toEqual(before);
    expect(
      await menu.evaluate((element) => getComputedStyle(element).transform),
    ).toBe(transform);
  });
}
