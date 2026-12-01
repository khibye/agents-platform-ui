import { expect, test } from "../../../../coverage/fixture";
import {
  review,
  showCandidate,
  snapshot,
} from "../../support/control-snapshot";

const actions = [
  {
    name: "notify_team",
    description: "Notify the team",
    args: { message: "Draft update" },
  },
  {
    name: "save_report",
    description: "Save the report",
    args: { name: "Draft" },
    display: {
      title: "Save the report",
      fields: [{ key: "name", label: "Name", kind: "string", required: true }],
    },
  },
];

test("multiple operations retain independent ordered decisions through the resume contract", async ({
  page,
}) => {
  const interrupt = review(actions);
  const pending = snapshot("approval", interrupt);
  await page.route("**/v1/threads/control-fixture/control", (r) =>
    r.fulfill({ json: pending }),
  );
  await showCandidate(page, pending);
  const notify = page.getByRole("group", { name: "Notify team" });
  const save = page.getByRole("group", { name: "Save the report" });
  const composer = page.getByRole("region", { name: "Message composer" });
  await expect(composer.getByRole("textbox")).toBeDisabled();
  await expect(composer).toContainText("Review the action above to continue messaging.");
  await notify.getByRole("button", { name: "Reject" }).click();
  await save.getByRole("button", { name: "Edit" }).click();
  const args = save.getByRole("textbox", { name: "Name", exact: true });
  await expect(args).toBeFocused();
  await args.fill("");
  const confirm = page.getByRole("button", { name: "Confirm decisions" });
  expect(
    await args.evaluate((node) => (node as HTMLInputElement).checkValidity()),
  ).toBe(false);
  await args.fill("Revised");
  const request = page.waitForRequest(
    (r) => r.url().endsWith("/control") && r.method() === "POST",
  );
  await confirm.click();
  expect((await request).postDataJSON()).toMatchObject({
    action: "resume",
    interrupt_id: "int-fixture",
    revision: 3,
    run_id: "run-fixture",
    decisions: [
      { type: "reject" },
      {
        type: "edit",
        edited_action: { name: "save_report", args: { name: "Revised" } },
      },
    ],
  });
});

test("invalid nested edits cannot trap a batch when the user changes decisions", async ({
  page,
}) => {
  const pending = snapshot(
    "approval",
    review([
      {
        name: "notify_team",
        description: "Notify the team",
        args: { message: "Draft" },
      },
      {
        name: "save_report",
        description: "Save report",
        args: { profile: { title: "Draft" } },
      },
    ]),
  );
  await showCandidate(page, pending);
  await page
    .getByRole("group", { name: "Notify team" })
    .getByRole("button", { name: "Reject" })
    .click();
  const group = page.getByRole("group", { name: "Save report" });
  await group.getByRole("button", { name: "Edit" }).click();
  const json = group.locator(".cm-content[contenteditable=true]");
  await expect(json).toBeVisible();
  await json.fill("{");
  await expect(json).toHaveAttribute("aria-invalid", "true");
  const confirm = page.getByRole("button", { name: "Confirm decisions" });
  await expect(confirm).toBeDisabled();
  await group.getByRole("button", { name: "Reject" }).click();
  await expect(confirm).toBeEnabled();
  await group.getByRole("button", { name: "Edit" }).click();
  await expect(json).toHaveAttribute("aria-invalid", "false");
  await expect(confirm).toBeEnabled();
});
