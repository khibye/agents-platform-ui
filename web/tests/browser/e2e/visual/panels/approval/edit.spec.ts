import { expect, test } from "../../../../../coverage/fixture";
import {
  review,
  showCandidate,
  snapshot,
} from "../../../support/control-snapshot";
import { mkdirSync } from "node:fs";
import { repositoryPath } from "../../../../paths";

test("saving native approval edits requires explicit approval of the revised values", async ({
  page,
}) => {
  const action = {
    name: "reserve_book",
    description: "Tool execution requires approval Tool: reserve_book Args: {}",
    args: { book_id: "piranesi", branch_id: "west", quantity: 1 },
  };
  let current = snapshot("approval", review([action]));
  const decisions: string[] = [];
  await showCandidate(page, current);
  await page.route("**/v1/threads/control-fixture", (route) =>
    route.fulfill({ json: current }),
  );
  await page.route("**/v1/threads/control-fixture/control", async (route) => {
    const body = route.request().postDataJSON();
    decisions.push(body.decisions[0].type);
    const revised = { ...action, args: body.decisions[0].edited_action.args };
    current = snapshot("approval", { ...review([revised]), revision: 4 });
    await route.fulfill({ json: current });
  });
  const edit = page.getByRole("button", { name: "Edit", exact: true });
  await edit.click();
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(edit).toBeFocused();
  await expect(page.locator(".approvalFacts")).toContainText("2");
  await expect(
    page.getByRole("button", { name: "Approve", exact: true }),
  ).toBeVisible();
  expect(decisions).toEqual(["edit"]);
  await page.reload();
  await expect(page.locator(".approvalFacts")).toContainText("2");
});

test("schema bounds render a compact quantity control alongside named arguments", async ({
  page,
}) => {
  const action = {
    name: "reserve_book",
    description: "Reserve available copies after confirmation.",
    args: { book_id: "piranesi", branch_id: "west", quantity: 1 },
    display: {
      title: "Reserve book",
      fields: [
        { key: "book_id", label: "Book", kind: "string", required: true },
        { key: "branch_id", label: "Branch", kind: "string", required: true },
        {
          key: "quantity",
          label: "Quantity",
          kind: "integer",
          min: 1,
          max: 20,
        },
      ],
    },
  };
  await showCandidate(page, snapshot("approval", review([action])));
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Decrease quantity" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await expect(page.getByLabel("Quantity", { exact: true })).toHaveText("2");
  await expect(
    page.getByRole("textbox", { name: "Book", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Branch", exact: true }),
  ).toBeVisible();
  mkdirSync(repositoryPath(".artifacts/approval-redesign"), {
    recursive: true,
  });
  await page.locator(".proposal").screenshot({
    path: repositoryPath(
      ".artifacts/approval-redesign/en-light-bounded-edit.png",
    ),
  });
});

test("nested arguments remain readable and editable without breaking the review", async ({
  page,
}) => {
  await showCandidate(
    page,
    snapshot(
      "approval",
      review([
        {
          name: "update_profile",
          description: "Review the profile changes.",
          args: { profile: { display_name: "Charlie", notifications: true } },
        },
      ]),
    ),
  );
  await page.locator(".approvalNested summary").click();
  await expect(page.locator(".approvalNested .cm-content")).toContainText(
    "Charlie",
  );
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(
    page.locator(".proposal .cm-content[contenteditable=true]"),
  ).toBeVisible();
  const input = page.locator(".proposal .cm-content[contenteditable=true]");
  await input.fill("{");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeDisabled();
  await input.fill(
    JSON.stringify({ display_name: "Revised", notifications: false }),
  );
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeEnabled();
});
