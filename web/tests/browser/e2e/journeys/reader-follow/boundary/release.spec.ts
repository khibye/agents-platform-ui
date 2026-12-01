import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";

test("jumping to latest or sending a message releases an open disclosure's scroll hold", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await workspace.send(
    "Check Piranesi at West branch.\n" + "Catalog notes\n".repeat(40),
  );
  await expect(workspace.primaryEvidence).toBeVisible();
  const pane = page.locator(".transcript");
  const toggle = page.getByRole("button", { name: "Run activity" });
  await toggle.click();
  await expect(pane).toHaveAttribute("data-reading-activity", "");
  await pane.evaluate((el) => {
    el.scrollTop = 0;
  });
  await page.getByRole("button", { name: "Jump to latest" }).click();
  await expect(pane).not.toHaveAttribute("data-reading-activity", "");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".activityDisclosure")).toHaveAttribute(
    "data-phase",
    "closed",
  );
  await toggle.click();
  await expect(pane).toHaveAttribute("data-reading-activity", "");
  await workspace.send("Check Piranesi at North branch.");
  await expect(pane).not.toHaveAttribute("data-reading-activity", "");
});
