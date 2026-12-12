import { expect, test } from "../../../../../coverage/fixture";
import { editedThread, openEditorThread } from "./fixture";

for (const language of ["en", "he"]) {
  test(`${language} inline editing keeps multiline text, cancels with Escape and restores focus`, async ({
    page,
  }) => {
    await openEditorThread(page, language);
    const he = language === "he";
    const action = page.getByRole("button", {
      name: he ? "עריכת הודעה" : "Edit message",
      exact: true,
    });
    await expect(action).toHaveText("");
    await expect(action.locator("svg")).toHaveAttribute("aria-hidden", "true");
    await action.hover();
    await expect(action).toHaveCSS("opacity", "1");
    await expect(page.getByRole("tooltip")).toHaveText(
      he ? "עריכת הודעה" : "Edit message",
    );
    const bubble = page.locator(".question");
    const original = (await bubble.boundingBox())!;
    const reading = (await page.locator(".userMessageText").boundingBox())!;
    const bounds = await action.boundingBox();
    expect(bounds!.width).toBeGreaterThanOrEqual(24);
    expect(bounds!.height).toBeGreaterThanOrEqual(24);
    await action.focus();
    await action.press("Enter");
    const field = page.getByRole("textbox", {
      name: he ? "עריכת ההודעה שלך" : "Edit your message",
      exact: true,
    });
    await expect(field).toBeFocused();
    await expect(field).toHaveValue("Check the Central branch");
    await expect(field).toHaveCSS("text-align", "start");
    await expect.poll(async () => {
      const current = (await bubble.boundingBox())!;
      return current.y + current.height;
    }).toBeCloseTo(original.y + original.height, 0);
    const initial = (await field.boundingBox())!;
    const expanded = (await bubble.boundingBox())!;
    expect(expanded.width).toBeGreaterThanOrEqual(original.width);
    expect(expanded.x + expanded.width).toBeCloseTo(
      original.x + original.width,
      0,
    );
    expect(initial.x).toBeCloseTo(
      reading.x - (expanded.width - original.width),
      0,
    );
    expect(initial.width).toBeGreaterThanOrEqual(reading.width - 1);
    expect(initial.y).toBeCloseTo(reading.y - (expanded.height - original.height), 0);
    expect(expanded.y + expanded.height).toBeCloseTo(original.y + original.height, 0);
    const regenerate = page.getByRole("button", {
      name: he ? "שמירה ויצירת תשובה מחדש" : "Save and regenerate",
      exact: true,
    });
    await expect(regenerate).toHaveText("");
    await expect(regenerate.locator("svg.lucide-arrow-up")).toHaveAttribute("aria-hidden", "true");
    await expect(regenerate).toBeDisabled();
    await expect(page.locator(".messageEditor")).not.toContainText(
      he ? "ההודעה וכל מה שאחריה יוחלפו." : "Replaces this message",
    );
    await regenerate.hover();
    await expect(page.getByRole("tooltip")).toContainText(
      he ? "ההודעה וכל מה שאחריה יוחלפו." : "Replaces this message",
    );
    await field.fill("בדיקה חדשה\nNew second line\nA third line");
    await expect
      .poll(async () => (await field.boundingBox())!.height)
      .toBeGreaterThan(initial.height * 2);
    await field.press("Enter");
    await expect(field).toHaveValue("בדיקה חדשה\nNew second line\nA third line\n");
    await field.press("Control+Enter");
    await expect(field).toHaveValue("בדיקה חדשה\nNew second line\nA third line\n\n");
    await field.press("Shift+Enter");
    await expect(field).toHaveValue("בדיקה חדשה\nNew second line\nA third line\n\n\n");
    await expect(page.locator(".writingDesk textarea")).toBeDisabled();
    await field.press("Escape");
    await expect(field).toHaveCount(0);
    await expect(action).toBeFocused();
    await expect(action).toHaveCSS("opacity", "1");
    await expect(page.locator(".userMessageText")).toHaveText(
      "Check the Central branch",
    );
    await expect(page.locator(".answer")).toHaveText("The original answer.");
    await expect(page.locator(".writingDesk textarea")).toBeEnabled();
  });
}

test("pointer cancellation lets the message edit icon leave with hover", async ({ page }) => {
  await openEditorThread(page);
  const bubble = page.locator(".userMessage");
  const edit = bubble.getByRole("button", { name: "Edit message", exact: true });
  await bubble.hover();
  await expect(edit).toHaveCSS("opacity", "1");
  await edit.click();
  const cancel = bubble.getByRole("button", { name: "Cancel", exact: true });
  await cancel.hover();
  await expect(cancel).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(cancel.locator("svg")).toHaveCSS("stroke-width", "2.55px");
  await page.mouse.down();
  await expect(cancel).toHaveCSS("box-shadow", "none");
  await expect(cancel.locator("svg")).toHaveCSS("stroke-width", "2.75px");
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await expect(bubble.locator(".messageEditor")).toHaveCount(0);
  await expect(edit).toHaveCSS("opacity", "0");
  await bubble.hover();
  await expect(edit).toHaveCSS("opacity", "1");
});

test("saving waits for acknowledgement, prevents duplicate writes and follows the replacement run", async ({
  page,
}) => {
  const thread = await openEditorThread(page);
  const edited = "Check the North branch\nInclude opening hours";
  const response = Promise.withResolvers<void>();
  let requests = 0;
  await page.route(
    "**/v1/threads/control-fixture/messages/prompt/edit",
    async (route) => {
      requests++;
      expect(route.request().method()).toBe("POST");
      expect(route.request().postDataJSON()).toMatchObject({
        text: edited,
        locale: "en",
        expected_revision: 7,
        run_id: "run-fixture",
        expected_run_version: 2,
      });
      expect(route.request().postDataJSON().request_id).toEqual(
        expect.any(String),
      );
      await response.promise;
      await route.fulfill({ json: editedThread(thread, edited) });
    },
  );
  await page.getByRole("button", { name: "Edit message", exact: true }).click();
  const field = page.getByRole("textbox", {
    name: "Edit your message",
    exact: true,
  });
  await field.fill(edited);
  await page
    .getByRole("button", { name: "Save and regenerate", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Saving message…", exact: true }),
  ).toBeDisabled();
  await expect(field).toHaveAttribute("readonly", "");
  await page.locator(".messageEditor").dispatchEvent("submit");
  await page
    .getByRole("button", { name: "Cancel", exact: true })
    .dispatchEvent("click");
  await expect(field).toBeVisible();
  await expect(page.locator(".answer")).toHaveText("The original answer.");
  expect(requests).toBe(1);
  response.resolve();
  await expect(field).toHaveCount(0);
  await expect(page.locator(".userMessageText")).toHaveText(edited);
  await expect(
    page.getByRole("button", { name: "Resume queue", exact: true }),
  ).toHaveCount(0);
  await page.waitForFunction(
    () => typeof window.emitActivityEvent === "function",
  );
  await page.evaluate(() =>
    window.emitActivityEvent!({
      choices: [{ delta: { content: "The regenerated answer." } }],
      x_tact: {
        version: 1,
        type: "delta",
        thread_id: "control-fixture",
        run_id: "edited-run",
        cursor: 1,
      },
    }),
  );
  await expect(page.locator(".answer")).toHaveText("The regenerated answer.");
  await expect(page.locator(".writingDesk textarea")).toBeFocused();
});
