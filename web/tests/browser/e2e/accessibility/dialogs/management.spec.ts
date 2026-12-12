import { expect, test } from "../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../support/control-snapshot";

test("delete keeps a single request pending and supports retry after an error", async ({
  page,
}) => {
  await page.clock.install();
  const thread = snapshot("stopped", null);
  await showCandidate(page, thread);
  let attempts = 0;
  let respond: () => void = () => {};
  const pending = new Promise<void>((resolve) => {
    respond = resolve;
  });
  await page.route(
    "**/v1/threads/control-fixture?revision=*",
    async (route) => {
      attempts += 1;
      if (attempts === 1) await pending;
      await route.fulfill(
        attempts === 1 ? { status: 503, json: {} } : { status: 204 },
      );
    },
  );
  const options = page
    .locator(".pinnedChatTitle")
    .getByRole("button", { name: "Chat options" });
  await options.click();
  await page.getByRole("menuitem", { name: "Delete chat" }).click();
  const dialog = page.getByRole("dialog");
  const confirm = dialog.getByRole("button", { name: "Delete chat", exact: true });
  await expect(confirm).toHaveCSS("border-radius", "6px");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.keyboard.press("Escape");
  await expect(options).toBeFocused();
  await options.click();
  await page.getByRole("menuitem", { name: "Delete chat" }).click();
  await dialog
    .getByRole("button", { name: "Delete chat", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toHaveText("Deleting chat…");
  await expect(
    dialog.getByRole("button", { name: "Delete chat", exact: true }),
  ).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  respond();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Couldn’t delete the chat. Try again.",
  );
  expect(attempts).toBe(1);
  await dialog
    .getByRole("button", { name: "Delete chat", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  const confirmation = page.getByText("Chat deleted", { exact: true });
  await expect(confirmation).toBeVisible();
  await page.clock.fastForward(4000);
  await expect(confirmation).toBeVisible();
  await page.clock.fastForward(2000);
  await expect(confirmation).toHaveCount(0);
});

test("archive can fail, retry and be undone from the acknowledgement", async ({
  page,
}) => {
  await page.clock.install();
  const thread = snapshot("stopped", null);
  await showCandidate(page, thread);
  const changes: boolean[] = [];
  let stored = thread;
  let respond: () => void = () => {};
  const pending = new Promise<void>((resolve) => {
    respond = resolve;
  });
  await page.route("**/v1/threads/control-fixture", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: stored });
    if (route.request().method() !== "PATCH") return route.fallback();
    const { archived } = route.request().postDataJSON();
    changes.push(archived);
    if (changes.length === 1) {
      await pending;
      return route.fulfill({ status: 503, json: {} });
    }
    stored = { ...thread, archived, metadataRevision: changes.length };
    await route.fulfill({ json: stored });
  });
  const options = page
    .locator(".pinnedChatTitle")
    .getByRole("button", { name: "Chat options" });
  const archive = page.getByRole("menuitem", { name: "Archive chat" });
  await options.click();
  await archive.click();
  await expect(
    page.getByText("Archiving chat…", { exact: true }),
  ).toBeVisible();
  respond();
  await expect(page.getByRole("alert")).toHaveText(
    "Couldn’t archive the chat. Try again.",
  );
  await page.clock.fastForward(6000);
  await expect(page.getByRole("alert")).toHaveText(
    "Couldn’t archive the chat. Try again.",
  );
  await options.click();
  await archive.click();
  await expect(
    page.getByText("Chat archived", { exact: true }),
  ).toBeVisible();
  const undo = page.getByRole("button", { name: "Undo", exact: true });
  await undo.hover();
  await expect(undo).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.clock.fastForward(6000);
  await expect(undo).toBeVisible();
  await undo.click();
  await expect(
    page.getByText("Chat restored", { exact: true }),
  ).toBeVisible();
  expect(changes).toEqual([true, true, false]);
});

test("the archive acknowledgement expires when nobody is using Undo", async ({ page }) => {
  await page.clock.install();
  const thread = snapshot("stopped", null);
  await showCandidate(page, thread);
  await page.route("**/v1/threads/control-fixture", (route) =>
    route.fulfill({ json: { ...thread, archived: true, metadataRevision: 1 } }),
  );
  await page.locator(".pinnedChatTitle").getByRole("button", { name: "Chat options" }).click();
  await page.getByRole("menuitem", { name: "Archive chat" }).click();
  const notice = page.locator(".serviceIssue");
  await expect(notice.getByText("Chat archived", { exact: true })).toBeVisible();
  const undo = notice.getByRole("button", { name: "Undo", exact: true });
  await undo.focus();
  await page.clock.fastForward(6000);
  await expect(undo).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.clock.fastForward(6000);
  await expect(notice).toHaveCount(0);
});

test("restore from archived conversations leaves a failed entry available for retry", async ({
  page,
}) => {
  let stored = { ...snapshot("stopped", null), archived: true };
  await showCandidate(page, stored);
  let attempts = 0;
  await page.route("**/v1/threads/control-fixture", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: stored });
    if (route.request().method() !== "PATCH") return route.fallback();
    attempts += 1;
    if (attempts === 1) return route.fulfill({ status: 503, json: {} });
    stored = { ...stored, archived: false, metadataRevision: 1 };
    await route.fulfill({ json: stored });
  });
  const archive = page
    .getByRole("complementary", { name: "History", exact: true })
    .getByRole("region", { name: "Archived", exact: true });
  const toggle = archive.getByRole("button", { name: "Archived", exact: true });
  if ((await toggle.getAttribute("aria-expanded")) === "false")
    await toggle.click();
  const restore = archive.getByRole("button", {
    name: "Restore chat · Review request",
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await restore.click();
  await expect(page.getByRole("alert")).toHaveText(
    "Couldn’t restore the chat. Try again.",
  );
  await expect(restore).toBeFocused();
  await restore.press("Enter");
  await expect(
    page.getByText("Chat restored", { exact: true }),
  ).toBeVisible();
  await expect(restore).toHaveCount(0);
  expect(attempts).toBe(2);
});
