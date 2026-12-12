import { expect, test } from "../../../../../coverage/fixture";
import { prepareCandidate } from "../../../visual/reference/states";

const labels = {
  en: ["Skip to content", "Pages", "Connected systems"],
  he: ["דילוג לתוכן", "דפים", "מערכות מחוברות"],
} as const;

for (const language of ["en", "he"] as const) {
  const [skip, pages, connections] = labels[language];
  test(`${language} first Tab skips navigation without changing the route`, async ({
    page,
  }) => {
    await prepareCandidate(page, { language, dark: false }, "desktop");
    const link = page.getByRole("link", { name: skip, exact: true });
    await expect(link).toBeAttached();
    await expect(link).not.toBeInViewport();
    const location = page.url();
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(page.locator("#workspace-content")).toBeFocused();
    await expect(page).toHaveURL(location);
  });

  test(`${language} short landscape menu scrolls to the last destination`, async ({
    page,
  }) => {
    await prepareCandidate(page, { language, dark: true }, "mobile");
    await page.setViewportSize({ width: 400, height: 245 });
    const name = { name: pages, exact: true };
    const toggle = page.getByRole("button", name);
    const nav = page.getByRole("navigation", name);
    await toggle.click();
    await expect(nav).toBeInViewport({ ratio: 1 });
    const last = nav.getByRole("link", { name: connections, exact: true });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    expect(await nav.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await last.click();
    await expect(page).toHaveURL(/connections$/);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const buttons = await page
      .locator(".globalbar button:visible")
      .evaluateAll((nodes) =>
        nodes
          .map((n) => n.getBoundingClientRect())
          .sort((a, b) => a.left - b.left)
          .every(
            (r, i, all) =>
              r.left >= 0 &&
              r.right <= innerWidth &&
              (i === 0 || r.left >= all[i - 1].right),
          ),
      );
    expect(buttons).toBe(true);
  });
}
