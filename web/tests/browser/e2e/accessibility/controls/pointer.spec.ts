import { expect, test } from "@playwright/test";
import { openLongConversation } from "../../support/long-thread";
import { Workspace } from "../../support/workspace";

test("utility icons stay still while primary-card feedback remains restrained", async ({
  page,
}) => {
  await new Workspace(page).open();
  const language = page.getByRole("button", { name: "Switch to Hebrew" });
  const icon = language.locator("svg");
  const bounds = (await language.boundingBox())!;
  const x = bounds.x + bounds.width - 2;
  const y = bounds.y + bounds.height / 2;

  await page.mouse.move(x, y);
  await expect(icon).toHaveCSS("translate", "none");
  expect(await language.boundingBox()).toEqual(bounds);

  const card = page.getByRole("button", { name: /^Start a chat/ });
  await card.hover({ position: { x: 20, y: 20 } });
  await expect(icon).toHaveCSS("translate", "none");
  const spotlight = () =>
    card.evaluate(
      (element) => getComputedStyle(element, "::after").backgroundImage,
    );
  await expect.poll(spotlight).toContain("radial-gradient");
  const firstPosition = await spotlight();
  await card.hover({ position: { x: 100, y: 35 } });
  await expect.poll(spotlight).not.toBe(firstPosition);

  await page.mouse.down();
  await expect.poll(spotlight).toBe("none");
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect.poll(spotlight).toBe("none");

  await page.mouse.move(x, y);
  await expect(icon).toHaveCSS("translate", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(icon).toHaveCSS("translate", "none");
  await expect(language).not.toHaveAttribute("style", /--pointer-shift/);
  await card.hover();
  await expect.poll(spotlight).toBe("none");
});

test("high contrast clears pointer effects and preserves the action", async ({
  page,
}) => {
  await new Workspace(page).open();
  const card = page.getByRole("button", { name: /^Start a chat/ });
  const arrow = card.locator("svg").last();
  await card.hover({ position: { x: 20, y: 20 } });
  await expect(arrow).toHaveCSS("translate", "none");
  await expect(card).toHaveAttribute("style", /--spotlight-center/);

  await page.emulateMedia({ forcedColors: "active" });
  await expect(card).not.toHaveAttribute("style", /--spotlight-center/);
  await card.hover({ position: { x: 100, y: 35 } });
  await expect(arrow).toHaveCSS("translate", "none");
  await expect(card).not.toHaveAttribute("style", /--pointer-shift/);
  await card.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("saved-chat controls stay still without decorative pointer tracking", async ({
  page,
}) => {
  await openLongConversation(page);
  const thread = page.locator(".historyItem > button.thread");
  const options = page.locator(".historyItem > button.conversationMenu");
  await thread.hover({ position: { x: 20, y: 16 } });
  await expect(thread).not.toHaveAttribute("style", /--spotlight-center/);
  await options.hover();
  await expect(thread).not.toHaveAttribute("style", /--spotlight-center/);
  await expect(options).not.toHaveAttribute("style", /--spotlight-center/);

  await new Workspace(page).open();
  const recent = page.locator(".resumeRow");
  await recent.hover({ position: { x: 24, y: 16 } });
  await expect(recent).not.toHaveAttribute("style", /--spotlight-center/);
  await recent.click();
  await expect(page).toHaveURL(/#\/chat\/bookstore-long-history$/);
});

 test("composer and toolbar utility glyphs never chase the pointer", async ({ page }) => {
  await openLongConversation(page);
  const controls = page.locator(".globalbar button.ico, .composer button.ico, button.sendIcon, .railDestination");
  for (const control of await controls.all()) {
    if (!(await control.isVisible())) continue;
    await control.hover({ position: { x: 4, y: 4 } });
    const icon = control.locator("svg").first();
    await expect(icon).toHaveCSS("translate", "none");
    await expect(control).not.toHaveAttribute("style", /--pointer-shift/);
  }
 });
