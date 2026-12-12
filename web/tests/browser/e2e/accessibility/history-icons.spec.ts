import { expect, test } from "@playwright/test";
import { Workspace } from "../support/workspace";

for (const appearance of ["light", "dark"]) {
  test(`History controls use the ${appearance} icon color`, async ({
    page,
  }) => {
    await page.route("**/v1/preferences", (route) =>
      route.fulfill({
        json: { language: "en", appearance, revision: 0 },
      }),
    );
    await page.route(
      (url) => url.pathname === "/v1/threads",
      (route) => route.fulfill({ json: { threads: [] } }),
    );
    const workspace = new Workspace(page);
    await workspace.open();
    await workspace.newConversation();
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      appearance,
    );
    const controls = page.locator(".historyHeading button svg");
    await expect(controls).toHaveCount(3);
    await expect(page.locator(".historyToggle svg")).toBeVisible();
    for (const icon of await controls.all()) {
      await expect(icon).toHaveCSS(
        "stroke",
        appearance === "dark" ? "rgb(169, 154, 166)" : "rgb(114, 100, 110)",
      );
    }
  });
}
