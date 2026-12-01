import { mkdirSync } from "node:fs";
import { repositoryPath } from "../../../../paths";
import { expect, test } from "../../../../../coverage/fixture";
import {
  installAuditEngine,
  checkAccessibility,
} from "../../../accessibility/audit/check";
import {
  review,
  showCandidate,
  snapshot,
} from "../../../support/control-snapshot";

test.use({ bypassCSP: true });

const action = {
  name: "reserve_book",
  description:
    "Tool execution requires approval Tool: reserve_book Args: {'book_id': 'piranesi', 'branch_id': 'west', 'quantity': 1}",
  args: { book_id: "piranesi", branch_id: "west", quantity: 1 },
};

for (const mode of [
  { language: "en", appearance: "light", width: 1280 },
  { language: "en", appearance: "dark", width: 1280 },
  { language: "he", appearance: "light", width: 390 },
  { language: "he", appearance: "dark", width: 390 },
]) {
  test(`native approval presents readable fields in ${mode.language} ${mode.appearance} at ${mode.width}`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: mode.width, height: 800 });
    await showCandidate(page, snapshot("approval", review([action])));
    await page.route("**/v1/preferences", (route) =>
      route.fulfill({
        json: {
          language: mode.language,
          appearance: mode.appearance,
          revision: 0,
        },
      }),
    );
    await page.reload();
    const panel = page.locator(".proposal");
    await expect(panel).toBeVisible();
    const writer = page.getByRole("region", {
      name: mode.language === "en" ? "Message composer" : "כתיבת הודעה",
    }).getByRole("textbox");
    await expect(writer).toBeInViewport({ ratio: 1 });
    await expect(writer).toBeDisabled();
    await expect(panel).not.toContainText("Tool execution requires approval");
    await expect(panel.locator("pre")).toHaveCount(0);
    await installAuditEngine(page);
    await checkAccessibility(page, "native-summary", info);
    await expect(panel).toContainText("piranesi");
    await expect(panel).toContainText("west");
    mkdirSync(repositoryPath(".artifacts/approval-redesign"), {
      recursive: true,
    });
    await panel.screenshot({
      path: repositoryPath(
        `.artifacts/approval-redesign/${mode.language}-${mode.appearance}-summary.png`,
      ),
    });
    await page
      .getByRole("button", {
        name: mode.language === "en" ? "Edit" : "עריכה",
        exact: true,
      })
      .click();
    await expect(panel.locator("textarea")).toHaveCount(0);
    await expect(panel.locator("input").first()).toBeFocused();
    await checkAccessibility(page, "native-editor", info);
    await panel.screenshot({
      path: repositoryPath(
        `.artifacts/approval-redesign/${mode.language}-${mode.appearance}-edit.png`,
      ),
    });
    const geometry = await panel.boundingBox();
    expect(geometry!.width).toBeLessThanOrEqual(mode.width);
    await info.attach(`approval-${mode.language}-${mode.appearance}.png`, {
      body: await panel.screenshot(),
      contentType: "image/png",
    });
  });
}
