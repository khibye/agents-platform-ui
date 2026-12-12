import { expect, test } from "../../../../../../coverage/fixture";
import { Workspace } from "../../../../support/workspace";

test("real Core regenerates a safe earlier message and removes edit access after a dangerous tool runs", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await workspace.send("Check availability of Piranesi at Central branch");
  await expect(workspace.evidence.first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Edit message", exact: true }),
  ).toHaveCount(1);
  await workspace.send("Check availability of Piranesi at East branch");
  await expect(page.locator(".assistantResponse")).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "Edit message", exact: true }),
  ).toHaveCount(2);
  const address = page.url();
  await page
    .locator(".question")
    .first()
    .getByRole("button", { name: "Edit message", exact: true })
    .click();
  const field = page.getByRole("textbox", {
    name: "Edit your message",
    exact: true,
  });
  const replacement = "Check availability of Piranesi at North branch";
  await field.fill(replacement);
  await page
    .getByRole("button", { name: "Save and regenerate", exact: true })
    .click();
  await expect(field).toHaveCount(0);
  await expect(workspace.questions).toHaveCount(1);
  await expect(workspace.questions).toHaveText(replacement);
  await expect(page.getByRole("button", { name: "Resume queue" })).toHaveCount(0);
  await expect(page.locator(".assistantResponse")).toHaveCount(1);
  await expect(
    page.locator('a[href*="/inventory/north/piranesi"]'),
  ).toBeVisible();
  await expect(page).toHaveURL(address);
  await page.reload();
  await expect(workspace.questions).toHaveText(replacement);
  await expect(
    page.getByRole("button", { name: "Edit message", exact: true }),
  ).toHaveCount(1);
  await workspace.send("Reserve 1 copy of Piranesi at Central branch");
  await workspace.waitForApproval();
  await expect(
    page.getByRole("button", { name: "Edit message", exact: true }),
  ).toHaveCount(2);
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.locator('a[href*="reservation"]').last()).toBeVisible();
  await page.reload();
  await expect(workspace.questions).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "Edit message", exact: true }),
  ).toHaveCount(0);
  await expect(page).toHaveURL(address);
});
