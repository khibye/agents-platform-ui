import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

test("editing an interrupted reservation requires explicit approval and survives reload", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await workspace.send("Reserve 2 copies of Piranesi at Central branch");
  await workspace.waitForApproval();
  const inventory = await page.context().newPage();
  const bookstore =
    process.env.TACT_BOOKSTORE_ORIGIN ?? "http://localhost:6174";
  await inventory.goto(new URL("/inventory/central/piranesi", bookstore).href);
  const available = inventory
    .locator("dt")
    .filter({ hasText: "Available" })
    .locator("+ dd");
  await expect(available).toContainText(/copies/);
  const before = Number.parseInt(await available.innerText(), 10);
  expect(before).toBeGreaterThanOrEqual(2);
  await page.bringToFront();
  const edit = page.getByRole("button", { name: "Edit", exact: true });
  const decrease = page.getByRole("button", { name: "Decrease copies" });
  await edit.focus();
  await edit.press("Enter");
  await expect(decrease).toBeFocused();
  await decrease.press("Escape");
  await expect(edit).toBeFocused();
  await edit.press("Enter");
  await expect(decrease).toBeFocused();
  await page.getByRole("button", { name: "Decrease copies" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await workspace.waitForApproval();
  await expect(edit).toBeFocused();
  await expect(page.locator(".proposal")).toContainText(/1/);
  await page.reload();
  await workspace.waitForApproval();
  await expect(page.locator(".proposal")).toContainText(/1/);
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  const receipt = page.locator('a[href*="reservation"]').last();
  await expect(receipt).toBeVisible();
  const href = await receipt.getAttribute("href");
  await page.reload();
  await expect(receipt).toHaveAttribute("href", href!);
  await expect(page.locator(".proposal")).toHaveCount(0);
  await inventory.reload();
  await expect(available).toHaveText(`${before - 1} copies`);
  await inventory.close();
});

test("rejecting a reservation yields a completed chat with no reservation record", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await workspace.send("Reserve a copy of Piranesi");
  await workspace.waitForApproval();
  await page.getByRole("button", { name: "Reject", exact: true }).click();
  await expect(workspace.editor).toBeEditable();
  await expect(workspace.editor).toBeFocused();
  await expect(page.locator(".transcript")).toContainText(/reject|declin/i);
  await expect(page.locator('a[href*="reservation"]')).toHaveCount(0);
});
