import { expect, test } from "../../../../coverage/fixture";
import {
  availableCopies,
  delayControl,
  openSecondTab,
  startConversation,
} from "./tabs";

test("stale approval across tabs cannot overwrite an edit and a lost success response recovers exactly one reservation", async ({
  page,
}) => {
  const first = await startConversation(
    page,
    "Reserve 2 copies of Piranesi at Central branch",
  );
  await first.waitForApproval();
  const second = await openSecondTab(page);
  await second.waitForApproval();
  const inventory = await page.context().newPage();
  const store = process.env.TACT_BOOKSTORE_ORIGIN ?? "http://localhost:6174";
  await inventory.goto(new URL("/inventory/central/piranesi", store).href);
  const before = await availableCopies(inventory);
  expect(before).toBeGreaterThanOrEqual(2);

  const stale = await delayControl(second.page);
  await second.page
    .getByRole("button", { name: "Approve", exact: true })
    .click();
  const request = await stale.arrived;
  expect(request.request().postDataJSON().decisions).toEqual([
    { type: "approve" },
  ]);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("button", { name: "Decrease copies" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".proposal")).toContainText(/1 × Piranesi/);
  const staleResponse = second.page.waitForResponse(
    (r) => r.url().endsWith("/control") && r.status() === 409,
  );
  await request.continue();
  await staleResponse;
  await expect(second.page.locator(".proposal")).toContainText(/1 × Piranesi/);
  await inventory.reload();
  expect(await availableCopies(inventory)).toBe(before);

  const lost = await delayControl(second.page);
  await second.page
    .getByRole("button", { name: "Approve", exact: true })
    .click();
  const accepted = await lost.arrived;
  // The Core accepts the genuine request. Only the delivery of its response is lost.
  const result = await accepted.fetch({ maxRetries: 0 });
  expect(result.status()).toBe(200);
  await accepted.abort("connectionreset");
  await second.page.reload();
  const receipt = second.page.locator('a[href*="/reservations/"]');
  await expect(receipt).toHaveCount(1);
  const href = await receipt.getAttribute("href");
  await page.reload();
  await expect(page.locator('a[href*="/reservations/"]')).toHaveAttribute(
    "href",
    href!,
  );
  await expect(page.locator(".proposal")).toHaveCount(0);
  await inventory.reload();
  expect(await availableCopies(inventory)).toBe(before - 1);
});
