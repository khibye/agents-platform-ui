import { expect, test, type Locator } from "@playwright/test";

async function expectGlyphOnly(button: Locator, stroke: string, ink: string) {
  await expect(button).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(button).toHaveCSS("border-top-width", "0px");
  await expect(button).toHaveCSS("box-shadow", "none");
  await expect(button).toHaveCSS("transform", "none");
  await expect(button.locator("svg")).toHaveCSS("stroke-width", stroke);
  await expect(button.locator("svg")).toHaveCSS("color", ink);
}

for (const [language, appearance] of [["en", "dark"], ["he", "light"]]) {
  test(`search utilities show glyph-only pointer feedback and visible keyboard focus (${language})`, async ({ page }) => {
    await page.route("**/v1/preferences", route => route.fulfill({
      json: { language, appearance, revision: 0 },
    }));
    await page.route(url => url.pathname === "/v1/threads", route => route.fulfill({
      json: {
        threads: [{
          id: "books", title: "Bookstore chat", agent_id: "bookstore", last_message_at: 1764162000005,
          archived: false, bookmarks: [], messages: [], queue: [], queue_revision: 0, cursor: 0, run: null,
        }],
      },
    }));
    await page.goto("/#/workspace");
    await expect(page.locator("html")).toHaveAttribute("data-theme", appearance);
    const ink = appearance === "dark" ? "rgb(252, 248, 253)" : "rgb(47, 37, 45)";
    const toolbar = page.locator(".globalbar .tools .ico").first();
    await toolbar.hover();
    await expectGlyphOnly(toolbar, "2.55px", ink);
    const filter = page.locator(".recentWork .chatAgentFilterTrigger");
    await filter.hover();
    await expectGlyphOnly(filter, "2.55px", ink);

    for (const section of [page.locator(".recentWork"), page.locator(".usedAgents")]) {
      const trigger = section.locator(".searchTrigger");
      await trigger.hover();
      await expectGlyphOnly(trigger, "2.55px", ink);
      await trigger.click();
      const search = section.getByRole("textbox");
      const close = section.locator(".searchClose");
      await search.fill("Book");
      await close.hover();
      await expectGlyphOnly(close, "2.55px", ink);
      await page.keyboard.press("Tab");
      await expect(close).toBeFocused();
      await expect(close).toHaveCSS("outline-style", "solid");
      await close.press("Enter");
      await expect(trigger).toBeFocused();

      await trigger.click();
      await close.hover();
      await page.mouse.down();
      await expectGlyphOnly(close, "2.75px", ink);
      await page.mouse.up();
      await expect(trigger).toBeVisible();
    }
  });
}
