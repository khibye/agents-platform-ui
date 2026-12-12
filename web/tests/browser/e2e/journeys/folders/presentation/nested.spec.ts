import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../../../../coverage/fixture";
import { capture, cases, nestedHistory } from "./fixture";

async function checkAge(
  row: Locator,
  label: string,
  timestamp: number,
  rtl: boolean,
  touch: boolean,
) {
  const time = row.locator("time.historyChatAge");
  await expect(time).toHaveText(label);
  await expect(time).toHaveAttribute(
    "datetime",
    new Date(timestamp).toISOString(),
  );
  await expect(time).toHaveCSS("direction", "ltr");
  await expect(time).toHaveCSS("opacity", "1");
  const bounds = (await time.boundingBox())!;
  const title = (await row.locator(".thread").boundingBox())!;
  const more = (await row.locator(".conversationMenu").boundingBox())!;
  const timeCenter = bounds.x + bounds.width / 2;
  const moreCenter = more.x + more.width / 2;
  if (touch) {
    if (rtl) expect(bounds.x).toBeGreaterThanOrEqual(more.x + more.width);
    else expect(bounds.x + bounds.width).toBeLessThanOrEqual(more.x);
  } else {
    expect(Math.abs(timeCenter - moreCenter)).toBeLessThanOrEqual(1);
  }
  const titleCenter = title.x + title.width / 2;
  if (rtl) expect(timeCenter).toBeLessThan(titleCenter);
  else expect(timeCenter).toBeGreaterThan(titleCenter);
}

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
      const historyNow = Date.now();
      const { title, folderMessageTime, regularMessageTime } =
        await nestedHistory(page, language, appearance, historyNow);
      await page.clock.setFixedTime(historyNow);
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
      const rtl = language === "he";
      await checkAge(nested, "0m", folderMessageTime, rtl, touch);
      await checkAge(regular, "1mo", regularMessageTime, rtl, touch);
      await expect(regular.locator("time.historyChatAge")).toHaveAttribute(
        "aria-label",
        rtl ? /^זמן שליחה משוער/ : /^Estimated send time/,
      );
      await expect(nested.locator("time.historyChatAge")).toHaveCSS(
        "font-size",
        touch ? "11px" : "10.5px",
      );
      if (name === "en-light-desktop") {
        await page.clock.setFixedTime(historyNow + 45000);
        await expect(nested.locator("time.historyChatAge")).toHaveText("1m");
      }
      if (!touch) {
        await nested.hover();
        await expect(nested.locator(".historyChatAge")).toHaveCSS(
          "opacity",
          "0",
        );
        await expect(regular.locator(".historyChatAge")).toHaveCSS(
          "opacity",
          "1",
        );
        await page.mouse.move(0, 0);
        await other.focus();
        await expect(other).toBeFocused();
        await expect(other).toHaveCSS("opacity", "1");
        await expect(regular.locator(".historyChatAge")).toHaveCSS(
          "opacity",
          "0",
        );
        await other.blur();
        await nested.hover();
      }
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
