import { expect, test } from "../../../../../coverage/fixture";
import { editedThread, openEditorThread } from "./fixture";

test("a stale edit keeps its draft, refreshes authority and can be retried deliberately", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const thread = await openEditorThread(page);
  let revision = 7;
  let writes = 0;
  let reads = 0;
  await page.route("**/v1/threads/control-fixture", (route) => {
    reads++;
    return route.fulfill({ json: { ...thread, revision } });
  });
  await page.route(
    "**/v1/threads/control-fixture/messages/prompt/edit",
    (route) => {
      writes++;
      if (writes === 1) {
        revision = 8;
        return route.fulfill({
          status: 409,
          json: { detail: "The conversation changed." },
        });
      }
      expect(route.request().postDataJSON().expected_revision).toBe(8);
      return route.fulfill({
        json: { ...editedThread(thread, "Preserved edit"), revision: 9 },
      });
    },
  );
  await page.getByRole("button", { name: "Edit message", exact: true }).click();
  const field = page.getByRole("textbox", {
    name: "Edit your message",
    exact: true,
  });
  await field.fill("Preserved edit");
  const bubble = page.locator(".userMessage:has(.messageEditor)");
  const before = (await bubble.boundingBox())!;
  await page
    .getByRole("button", { name: "Save and regenerate", exact: true })
    .click();
  await expect(page.locator(".messageEditor").getByRole("alert")).toContainText(
    "Your draft is kept",
  );
  const after = (await bubble.boundingBox())!;
  expect(after.width).toBeGreaterThan(before.width);
  expect(after.height).toBeGreaterThan(before.height);
  async function alertLayout() {
    return bubble.evaluate(row => {
      const alert = row.querySelector('[role="alert"]')!;
      const text = document.createRange();
      text.selectNodeContents(alert);
      const lines = [...text.getClientRects()];
      const buttons = [...row.querySelectorAll("button")];
      const frame = row.getBoundingClientRect();
      return {
        lines: lines.length,
        separatesControls: alert.getBoundingClientRect().top >= Math.max(
          ...buttons.map(button => button.getBoundingClientRect().bottom),
        ),
        contained: lines.every(line => line.left >= frame.left && line.right <= frame.right),
      };
    });
  }
  expect(await alertLayout()).toEqual({ lines: 1, separatesControls: true, contained: true });
  await page.setViewportSize({ width: 390, height: 780 });
  await expect.poll(alertLayout).toMatchObject({ separatesControls: true, contained: true });
  await expect(field).toHaveValue("Preserved edit");
  await expect.poll(() => reads).toBeGreaterThan(0);
  await expect(page.locator(".answer")).toHaveText("The original answer.");
  await page
    .getByRole("button", { name: "Save and regenerate", exact: true })
    .click();
  await expect(field).toHaveCount(0);
  await expect(page.locator(".userMessageText")).toHaveText("Preserved edit");
  expect(writes).toBe(2);
});

test("server revocation keeps the failed draft readable and never offers an unauthorized save", async ({
  page,
}) => {
  const thread = await openEditorThread(page);
  await page.route("**/v1/threads/control-fixture", (route) =>
    route.fulfill({
      json: {
        ...thread,
        revision: 8,
        messages: thread.messages.map((message) => ({
          ...message,
          can_edit: false,
        })),
      },
    }),
  );
  await page.route(
    "**/v1/threads/control-fixture/messages/prompt/edit",
    (route) => route.fulfill({ status: 409, json: {} }),
  );
  await page.getByRole("button", { name: "Edit message", exact: true }).click();
  const field = page.getByRole("textbox", {
    name: "Edit your message",
    exact: true,
  });
  await field.fill("Keep this draft");
  await page
    .getByRole("button", { name: "Save and regenerate", exact: true })
    .click();
  await expect(field).toHaveValue("Keep this draft");
  await expect(
    page.getByRole("button", { name: "Save and regenerate", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit message", exact: true }),
  ).toHaveCount(0);
});

test("saved messages from an older server fail closed without edit controls", async ({
  page,
}) => {
  const thread = await openEditorThread(page);
  await page.route("**/v1/threads/control-fixture", (route) =>
    route.fulfill({
      json: {
        ...thread,
        messages: thread.messages.map(({ can_edit, ...message }) => message),
      },
    }),
  );
  await page.reload();
  await expect(page.locator(".userMessageText")).toHaveText(
    "Check the Central branch",
  );
  await expect(
    page.getByRole("button", { name: "Edit message", exact: true }),
  ).toHaveCount(0);
});
