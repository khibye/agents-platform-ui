import { expect, test, type Locator } from "@playwright/test";
import { showCandidate, snapshot } from "../../support/control-snapshot";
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
  await page.getByRole("button", { name: /^Start a chat/ }).click();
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
  const language = page.getByRole("button", { name: /^Start a chat/ });
  await language.hover();
  await page.mouse.down();
  await expect(language).not.toHaveCSS("transform", "none");
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect(language).toHaveCSS("transform", "none");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".workspaceOverview")).toHaveCSS("animation-duration", "0s");
  await language.hover();
  await page.mouse.down();
  await expect(language).toHaveCSS("transform", "none");
  await expect(language).toHaveCSS("transition-property", "none");
  await page.mouse.move(0, 0);
  await page.mouse.up();
});

async function checkButtonFeedback(button: Locator, animated: boolean) {
  const page = button.page();
  const color = () => button.evaluate((node) => getComputedStyle(node).backgroundColor);
  const settle = () => button.evaluate(async (node) => {
    await new Promise(requestAnimationFrame);
    await Promise.allSettled(node.getAnimations().map((motion) => motion.finished));
  });
  await page.mouse.move(0, 0);
  await settle();
  const resting = await color();
  const transitions = await button.evaluateHandle((node) => {
    const properties: string[] = [];
    node.addEventListener("transitionrun", (event) => {
      properties.push((event as TransitionEvent).propertyName);
    });
    return properties;
  });

  await button.hover();
  await expect.poll(color).not.toBe(resting);
  if (animated) {
    await expect.poll(() => transitions.jsonValue()).toContain("background-color");
    await settle();
  }

  const hovered = await color();
  await page.mouse.down();
  await expect.poll(color).not.toBe(hovered);
  if (animated) {
    await expect.poll(() => transitions.jsonValue()).toContain("transform");
    await expect(button).not.toHaveCSS("transform", "none");
  } else {
    await expect(button).toHaveCSS("transform", "none");
    await expect(button).toHaveCSS("transition-property", "none");
    expect(await transitions.jsonValue()).toEqual([]);
  }

  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect(button).toHaveCSS("transform", "none");
  await expect.poll(color).toBe(resting);
  await transitions.dispose();
}

for (const reduced of [false, true]) {
  test(`buttons distinguish hover from press in task flows and shared tools (reduced=${reduced})`, async ({ page }) => {
    const motion = { reducedMotion: reduced ? "reduce" : "no-preference" } as const;
    const locale = { language: "en", appearance: reduced ? "light" : "dark" };
    await page.route("**/v1/preferences", (route) =>
      route.fulfill({ json: { ...locale, revision: 0 } }),
    );
    await page.emulateMedia(motion);
    await page.goto("/#/connections");
    const add = page.getByRole("button", { name: "Create Chaser", exact: true });
    await expect(page.locator("html")).toHaveAttribute("data-theme", locale.appearance);
    await add.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(add).toBeFocused();
    await expect(add).toHaveCSS("outline-style", "solid");
    await page.keyboard.down("Space");
    await expect(add).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(add).toBeFocused();
    await page.keyboard.up("Space");
    const agentDialog = page.getByRole("form", { name: "Create Chaser", exact: true });
    await agentDialog.getByRole("textbox", { name: "Chaser name" }).fill("Test agent");
    await agentDialog.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
    await checkButtonFeedback(agentDialog.getByRole("button", { name: "Create Chaser", exact: true }), !reduced);
    await checkButtonFeedback(agentDialog.getByRole("button", { name: "Cancel" }), !reduced);
    await agentDialog.getByRole("button", { name: "Cancel" }).click();

    await showCandidate(page, snapshot("stopped", null), locale, motion.reducedMotion);
    await page.locator(".pinnedChatTitle").getByRole("button", { name: "Chat options" }).click();
    await page.getByRole("menuitem", { name: "Delete chat" }).click();
    const dialog = page.getByRole("dialog");
    await checkButtonFeedback(dialog.getByRole("button", { name: "Delete chat" }), !reduced);
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await new Workspace(page).open();
    await page.getByRole("button", { name: /^Start a chat/ }).click();
    await checkButtonFeedback(page.getByRole("dialog").getByRole("button", { name: /^Bookstore/ }), !reduced);
  });
}
