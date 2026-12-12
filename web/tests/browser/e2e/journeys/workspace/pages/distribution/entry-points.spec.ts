import { expect, test } from "../../../../../../coverage/fixture";
import { prepareCandidate } from "../../../../visual/reference/states";

for (const [language, workspace, preferences] of [
  ["en", "Workspace", "Preferences"],
  ["he", "סביבת עבודה", "העדפות"],
] as const) {
  test(`${language} global destinations have a single entry point`, async ({
    page,
  }) => {
    await prepareCandidate(
      page,
      { language, dark: language === "he" },
      "desktop",
    );
    const header = page.getByRole("banner");
    const settings = { name: preferences, exact: true };
    const home = { name: workspace, exact: true };
    await page.locator(".resourceMenu summary").click();
    await expect.soft(header.getByRole("button", home)).toHaveCount(0);
    await expect.soft(header.getByRole("link", home)).toHaveCount(0);
    await expect.soft(page.getByRole("link", settings)).toHaveCount(0);
    await expect.soft(page.getByRole("button", settings)).toHaveCount(1);
    const settingsButton = header.getByRole("button", settings);
    await settingsButton.click();
    const panel = page.getByRole("dialog", settings);
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("heading", settings)).toBeFocused();
    await expect(settingsButton).toHaveAttribute("aria-expanded", "true");
    const signOut = panel.getByRole("button", {
      name: language === "en" ? "Sign out" : "יציאה מהחשבון",
      exact: true,
    });
    await expect(signOut).toBeVisible();
    await page.setViewportSize({ width: 320, height: 680 });
    await expect(panel).toBeInViewport({ ratio: 1 });
    await expect(signOut).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(settingsButton).toBeFocused();
    await settingsButton.click();
    await expect(panel).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("heading", home).click();
    await expect(settingsButton).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("heading", home)).toBeVisible();
  });
}
