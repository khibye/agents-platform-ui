import { expect, test } from "../../../../../../coverage/fixture";
import { review, showCandidate, snapshot } from "../../../../support/control-snapshot";

test("a pending decision blocks duplicates and failure leaves the review actionable", async ({ page }) => {
  const action = {
    name: "reserve_book",
    description: "Reserve a copy",
    args: { book_id: "piranesi", branch_id: "west", quantity: 1 },
  };
  await showCandidate(page, snapshot("approval", review([action])));
  const decisions: string[] = [];
  const response = Promise.withResolvers<void>();
  await page.route("**/v1/threads/control-fixture/control", async (route) => {
    const body = route.request().postDataJSON();
    const choice = body.decisions[0].type;
    decisions.push(choice);
    if (choice === "approve") {
      await response.promise;
      await route.fulfill({ status: 500, json: { detail: "Failed decision" } });
    } else {
      await route.fulfill({ json: snapshot("running", null) });
    }
  });

  const approve = page.getByRole("button", { name: "Approve", exact: true });
  const edit = page.getByRole("button", { name: "Edit", exact: true });
  const reject = page.getByRole("button", { name: "Reject", exact: true });
  await approve.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect(page.getByRole("status").filter({ hasText: "Submitting decision" })).toHaveCount(1);
  await expect(page.locator(".proposal")).toHaveAttribute("aria-busy", "true");
  await expect(approve).toBeDisabled();
  await expect(edit).toBeDisabled();
  await expect(reject).toBeDisabled();
  response.resolve();
  await expect(page.locator(".proposal")).toHaveAttribute("aria-busy", "false");
  await expect(approve).toBeEnabled();
  await expect(edit).toBeEnabled();
  await reject.click();
  await expect(page.locator(".proposal")).toHaveCount(0);
  expect(decisions).toEqual(["approve", "reject"]);
});
