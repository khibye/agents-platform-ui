import { expect, test } from "../../../../../../coverage/fixture";
import { editedThread, openEditorThread } from "../fixture";
import {
  attention,
  enable,
  installDesktop,
  notices,
} from "../../../notifications/fixture";

test("an edit acknowledged after leaving the conversation still streams and announces its background answer", async ({
  page,
}) => {
  await installDesktop(page);
  const thread = await openEditorThread(page);
  await enable(page);
  const response = Promise.withResolvers<void>();
  const edited = "Check the North branch";
  await page.route(
    "**/v1/threads/control-fixture/messages/prompt/edit",
    async (route) => {
      await response.promise;
      await route.fulfill({ json: editedThread(thread, edited) });
    },
  );
  await page.getByRole("button", { name: "Edit message", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Edit your message", exact: true })
    .fill(edited);
  await page
    .getByRole("button", { name: "Save and regenerate", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Saving message…", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("navigation", { name: "Pages", exact: true })
    .getByRole("link", { name: "Workspace", exact: true })
    .click();
  await expect(page.locator(".workspaceOverview")).toBeVisible();
  await attention(page, false);
  response.resolve();
  await page.waitForFunction(
    () => typeof window.emitActivityEvent === "function",
    undefined,
    { timeout: 5_000 },
  );
  await page.evaluate(() =>
    window.emitActivityEvent!({
      choices: [{ delta: {} }],
      x_tact: {
        version: 1,
        type: "final",
        thread_id: "control-fixture",
        run_id: "edited-run",
        cursor: 1,
        payload: {
          sections: [
            {
              order: 1,
              content: "The background regenerated answer.",
              evidences: [],
            },
          ],
          unresolved: [],
        },
      },
    }),
  );
  await expect.poll(() => notices(page)).toBe(1);
  await expect(page.locator(".workspaceOverview")).toBeVisible();
  await page.evaluate(() => window.desktopFixture.notices[0].onclick?.());
  await expect(page).toHaveURL(/#\/chat\/control-fixture$/);
  await expect(page.locator(".userMessageText")).toHaveText(edited);
  await expect(page.locator(".answer")).toHaveText(
    "The background regenerated answer.",
  );
});
