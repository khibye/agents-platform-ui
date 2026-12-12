import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../../../../coverage/fixture";
import { capture, cases, nestedHistory } from "./fixture";

async function checkMore(more: Locator, touch: boolean) {
  await expect(more).toBeInViewport({ ratio: 1 });
  await expect(more).toHaveCSS("opacity", "1");
  const measured = await more.evaluate((button) => {
    const bounds = button.getBoundingClientRect();
    const body = button.closest(".historySectionBody")!.getBoundingClientRect();
    const row = button.closest(".historyItem")!.getBoundingClientRect();
    const middle = document.elementFromPoint(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
    );
    return {
      bounds: bounds.toJSON(),
      body: body.toJSON(),
      row: row.toJSON(),
      hit: middle?.closest("button") === button,
    };
  });
  for (const container of [measured.body, measured.row]) {
    expect(measured.bounds.left).toBeGreaterThanOrEqual(container.left);
    expect(measured.bounds.right).toBeLessThanOrEqual(container.right);
  }
  expect(measured.hit).toBeTruthy();
  if (touch) {
    expect(measured.bounds.width).toBeGreaterThanOrEqual(44);
    expect(measured.bounds.height).toBeGreaterThanOrEqual(44);
  }
}

async function checkReveal(
  page: Page,
  row: Locator,
  title: string,
  rtl: boolean,
) {
  const label = row.locator(".listTitle");
  await expect(label).toHaveAttribute("data-overflow");
  await expect(label).not.toHaveCSS("mask-image", "none");
  await row.locator(".thread").hover();
  const hint = page.getByRole("tooltip");
  await expect(hint).toHaveText(title);
  await expect(hint).toBeVisible();
  const box = (await hint.boundingBox())!;
  const bounds = (await row.boundingBox())!;
  const gap = rtl
    ? bounds.x - box.x - box.width
    : box.x - bounds.x - bounds.width;
  expect(gap).toBeGreaterThanOrEqual(7);
  await checkMore(row.locator(".conversationMenu"), false);
  await expect
    .poll(() =>
      label
        .locator("span")
        .evaluate(
          (element) =>
            new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
        )
        .then((x) => (rtl ? x : -x)),
    )
    .toBeGreaterThan(1);
}

for (const { language, appearance, touch, name, options } of cases) {
  test.describe(name, () => {
    test.use(options);
    test("nested titles and More controls stay within their actual scrolling region", async ({
      page,
    }) => {
      const title = await nestedHistory(page, language, appearance);
      const nested = page.locator(".folderChildren .historyItem").last();
      await expect(nested).toBeVisible();
      await nested.scrollIntoViewIfNeeded();
      await expect(nested.locator(".thread")).toHaveCSS(
        "background-color",
        "rgba(0, 0, 0, 0)",
      );
      await expect(nested.locator(".listTitle")).toHaveAttribute(
        "data-overflow",
      );
      const more = nested.locator(".conversationMenu");
      const regular = page.locator(
        '.historySection[data-section="conversations"] .historyItem',
      );
      const other = regular.locator(".conversationMenu");
      for (const menu of [more, other]) {
        await expect(menu).toHaveCSS("opacity", touch ? "1" : "0");
        await expect(menu).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      }
      await expect(more.locator("svg")).toHaveCSS(
        "color",
        await other
          .locator("svg")
          .evaluate((icon) => getComputedStyle(icon).color),
      );
      if (!touch) await nested.hover();
      await checkMore(more, touch);
      if (touch) await more.tap();
      else await more.click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(more).toBeFocused();
      if (!touch) {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await checkReveal(page, regular, title, language === "he");
        await page.mouse.move(0, 0);
        await expect(page.getByRole("tooltip")).toHaveCount(0);
        await checkReveal(page, nested, title, language === "he");
      }
      await capture(page, `nested-${name}`);
    });
  });
}
