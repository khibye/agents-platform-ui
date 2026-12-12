import { test, expect } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";
import { installAuditEngine, checkAccessibility } from "./check";

// The engine is injected only into this test context. Product journeys exercise the published CSP.
test.use({ bypassCSP: true, reducedMotion: "reduce" });

for (const appearance of ["light", "dark"]) {
  test(
    "workspace, agent selection, conversation and approval accessibility in " +
      appearance,
    async ({ page }, info) => {
      await page.route("**/v1/preferences", (r) =>
        r.fulfill({ json: { language: "en", appearance, revision: 0 } }),
      );
      const workspace = new Workspace(page);
      await workspace.open();
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        appearance,
      );
      await installAuditEngine(page);
      await checkAccessibility(page, "workspace", info);
      await page.getByRole("button", { name: /^Start a chat/ }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await checkAccessibility(page, "select-agent", info);
      await dialog.getByRole("button", { name: /Bookstore/ }).click();
      await workspace.send("Check Piranesi availability in the Central branch");
      await expect(workspace.evidence.first()).toBeVisible();
      await checkAccessibility(page, "conversation", info);
      await workspace.send("Reserve one copy of Piranesi at Central");
      await workspace.waitForApproval();
      await checkAccessibility(page, "approval", info);
    },
  );
}
