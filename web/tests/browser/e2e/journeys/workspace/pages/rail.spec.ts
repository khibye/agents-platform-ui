import type { Locator } from "@playwright/test";
import { expect, test } from "../../../../../coverage/fixture";
import { prepareCandidate } from "../../../visual/reference/states";

const labels = {
  en: { menu: "Pages", workspace: "Workspace", connections: "Connected systems" },
  he: { menu: "דפים", workspace: "סביבת עבודה", connections: "מערכות מחוברות" },
};

async function checkHover(link: Locator, title: string, rtl: boolean) {
  await link.hover();
  const tooltip = link.page().getByRole("tooltip");
  await expect(tooltip).toHaveText(title);
  const tip = (await tooltip.boundingBox())!;
  const trigger = (await link.boundingBox())!;
  if (rtl) expect(tip.x + tip.width).toBeLessThan(trigger.x);
  else expect(tip.x).toBeGreaterThan(trigger.x + trigger.width);
}

for (const language of ["en", "he"] as const) {
  const names = labels[language];
  for (const size of ["desktop", "mobile"] as const) {
    test(`${size} ${language} pages menu reflects the route and browser history`, async ({
      page,
    }) => {
      await prepareCandidate(page, { language, dark: language === "he" }, size);
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      const menu = { name: names.menu, exact: true };
      const nav = page.getByRole("navigation", menu);
      const toggle = page.getByRole("button", menu);
      const current = nav.locator('[aria-current="page"]');
      if (size === "mobile") await toggle.click();
      await expect(nav).toBeVisible();
      if (size === "desktop") {
        const toolbar = page.locator(".globalbar");
        await expect(toolbar).toHaveCSS("background-attachment", "fixed, scroll");
        await expect.poll(() => page.locator(".globalbar, .workspaceRail, .shell").evaluateAll(
          (surfaces) => new Set(surfaces.map((surface) => getComputedStyle(surface).background)).size,
        )).toBe(1);
      }
      const rtl = language === "he";
      await expect.poll(async () => {
        const bounds = (await nav.boundingBox())!;
        return rtl ? page.viewportSize()!.width - bounds.x - bounds.width : bounds.x;
      }).toBeLessThan(32);
      await expect(current).toHaveAccessibleName(names.workspace);
      const connections = nav.getByRole("link", {
        name: names.connections,
        exact: true,
      });
      await expect(connections).toHaveAttribute("href", /#\/connections$/);
      if (size === "desktop") await checkHover(connections, names.connections, rtl);
      await connections.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/connections$/);
      if (size === "mobile") {
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await toggle.click();
      }
      await expect(current).toHaveAccessibleName(names.connections);
      if (size === "mobile") await page.keyboard.press("Escape");
      await page.goBack();
      if (size === "mobile") await toggle.click();
      await expect(current).toHaveAccessibleName(names.workspace);
      expect(
        await page
          .locator("html")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
    });
  }
}
