import type { Locator } from "@playwright/test";
import { expect, test } from "../../../../../coverage/fixture";
import { prepareCandidate } from "../../../visual/reference/states";

const labels = {
  en: { menu: "Pages", workspace: "Workspace", notifications: "Notifications" },
  he: { menu: "דפים", workspace: "סביבת עבודה", notifications: "התראות" },
};

async function checkHover(link: Locator, title: string) {
  await link.hover();
  const tooltip = link.page().getByRole("tooltip");
  await expect(tooltip).toHaveText(title);
  expect((await tooltip.boundingBox())!.x).toBeGreaterThan(
    (await link.boundingBox())!.x,
  );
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
      expect((await nav.boundingBox())!.x).toBeLessThan(32);
      await expect(current).toHaveAccessibleName(names.workspace);
      const notifications = nav.getByRole("link", {
        name: names.notifications,
        exact: true,
      });
      await expect(notifications).toHaveAttribute("href", /#\/notifications$/);
      if (size === "desktop") await checkHover(notifications, names.notifications);
      await notifications.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/notifications$/);
      if (size === "mobile") {
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await toggle.click();
      }
      await expect(current).toHaveAccessibleName(names.notifications);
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
