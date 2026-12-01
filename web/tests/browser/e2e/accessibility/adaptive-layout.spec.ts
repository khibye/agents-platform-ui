import { expect, test } from "@playwright/test";
import { openLongConversation } from "../support/long-thread";
import { Workspace } from "../support/workspace";

test("short narrow chat keeps the transcript and delivery controls on screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 280 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openLongConversation(page);
  const writer = page
    .locator(".writingDesk textarea:not([aria-hidden])")
    .first();
  await writer.fill("A long draft. ".repeat(80));
  await expect
    .poll(() =>
      page.locator(".transcriptStage").evaluate((el) => el.clientHeight),
    )
    .toBeGreaterThan(40);
  await expect(page.locator(".delivery .sendIcon")).toBeInViewport({
    ratio: 1,
  });
  expect(
    await page.locator("html").evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("an agent chooser fits a short window and can scroll to its last entry", async ({
  page,
}) => {
  await page.setViewportSize({ width: 480, height: 190 });
  const workspace = new Workspace(page);
  await workspace.open();
  await page.getByRole("button", { name: /^Single agent/ }).click();
  const chooser = page.getByRole("dialog");
  await expect(chooser).toBeInViewport({ ratio: 1 });
  await chooser.getByRole("button").last().scrollIntoViewIfNeeded();
  await expect(chooser.getByRole("button").last()).toBeInViewport({ ratio: 1 });
});

test("forced colors distinguish the reading marker and focused editor", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await openLongConversation(page);
  const current = page.locator(".turnMarks .highlighted i");
  await expect(current).toBeAttached();
  const styleOf = (el: Element) => getComputedStyle(el).backgroundColor;
  const otherColor = await page
    .locator(".turnMarks button:not(.highlighted) i")
    .first()
    .evaluate(styleOf);
  expect(await current.evaluate(styleOf)).not.toBe(otherColor);
  await page
    .locator(".writingDesk textarea:not([aria-hidden])")
    .first()
    .focus();
  await expect(page.locator(".writingDesk")).toHaveCSS(
    "outline-style",
    "solid",
  );
});
