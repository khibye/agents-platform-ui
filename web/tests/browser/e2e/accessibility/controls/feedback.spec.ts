import { expect, test } from "@playwright/test";
import { Workspace } from "../../support/workspace";

test("keyboard focus stays visible on the workspace disclosure and writer", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  const disclosure = page.locator(".resourceMenu summary");
  await disclosure.focus();
  await disclosure.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(disclosure).toBeFocused();
  await expect(disclosure).toHaveCSS("outline-style", "solid");

  await workspace.newConversation();
  const writer = page.locator(".writingDesk");
  const focusedShadow = await writer.evaluate(
    (el) => getComputedStyle(el).boxShadow,
  );
  await writer.locator("textarea:not([aria-hidden])").blur();
  await expect(writer).not.toHaveCSS("box-shadow", focusedShadow);
});

test("an unavailable agent keeps its resting appearance during pointer interaction", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await page.getByRole("button", { name: /^Single agent/ }).click();
  const unavailable = page
    .getByRole("dialog")
    .getByRole("button", { name: /^Mail/ });
  await expect(unavailable).toBeDisabled();
  const restingSurface = await unavailable.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );

  await unavailable.hover();
  await page.mouse.down();
  await expect(unavailable).toHaveCSS("background-color", restingSurface);
  await expect(unavailable).toHaveCSS("transform", "none");
  await page.mouse.up();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("press feedback respects reduced motion", async ({ page }) => {
  const workspace = new Workspace(page);
  await workspace.open();
  const language = page.getByRole("button", { name: /^Single agent/ });
  await language.hover();
  await page.mouse.down();
  await expect(language).not.toHaveCSS("transform", "none");
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect(language).toHaveCSS("transform", "none");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await language.hover();
  await page.mouse.down();
  await expect(language).toHaveCSS("transform", "none");
  await page.mouse.move(0, 0);
  await page.mouse.up();
});
