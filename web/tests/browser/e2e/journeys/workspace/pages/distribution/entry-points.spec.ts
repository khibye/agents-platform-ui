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
    await expect(page).toHaveURL(/preferences$/);
    await expect(settingsButton).toHaveAttribute("aria-current", "page");
    await page.getByRole("link", home).click();
    await expect(settingsButton).not.toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", home)).toBeVisible();
  });
}
