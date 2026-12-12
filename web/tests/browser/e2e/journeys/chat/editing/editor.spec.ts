import { expect, test } from "../../../../../coverage/fixture";
import { editableThread, editedThread, openEditorThread } from "./fixture";
import { showCandidate } from "../../../support/control-snapshot";
import { holdReply } from "../../reader-follow/pending/arrival/stream";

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

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`regenerating while reading an earlier turn retains its viewport position (${reducedMotion})`, async ({ page }) => {
    const thread = editableThread();
    const edited = "Check the North branch instead";
    const prefix = Array.from({ length: 16 }, (_, index) => [
      { id: `keep-${index}`, role: "user", content: `Retained prompt ${index}`, can_edit: false },
      { id: `reply-${index}`, role: "assistant", content: "Retained answer.\n".repeat(4), can_edit: false },
    ]).flat();
    const suffix = Array.from({ length: 5 }, (_, index) => ({
      id: `remove-${index}`, role: "assistant", content: "Old answer.\n".repeat(4), can_edit: false,
    }));
    const response = Promise.withResolvers<void>();
    await holdReply(page);
    await page.route("**/v1/threads/control-fixture/messages/prompt/edit", async route => {
      await response.promise;
      const replacement = editedThread(thread, edited);
      await route.fulfill({ json: {
        ...replacement,
        messages: [...prefix, ...replacement.messages],
        message_page: { generation: 1, total: prefix.length + 1 },
      } });
    });
    const original = {
      ...thread,
      messages: [...prefix, ...thread.messages, ...suffix],
      message_page: { generation: 0, total: prefix.length + thread.messages.length + suffix.length },
    };
    await showCandidate(page, original, { language: "en", appearance: "light" }, reducedMotion);
    const transcript = page.locator(".transcript");
    await transcript.locator('[data-turn-anchor="prompt"] .messageEditButton').click();
    await transcript.locator("textarea").fill(edited);

    const anchor = transcript.locator('[data-turn-anchor="keep-12"]');
    const anchorOffset = () => anchor.evaluate(row =>
      row.getBoundingClientRect().top - row.closest(".transcript")!.getBoundingClientRect().top);
    await transcript.hover();
    await transcript.locator('[data-turn-anchor="prompt"]').evaluate(async row => {
      await Promise.allSettled(row.getAnimations({ subtree: true }).map(animation => animation.finished));
    });
    await anchor.evaluate(row => {
      const pane = row.closest(".transcript")!;
      pane.scrollTop += row.getBoundingClientRect().top - pane.getBoundingClientRect().top - 45;
    });
    await page.mouse.wheel(0, -24);
    await expect.poll(anchorOffset).toBeGreaterThanOrEqual(65);
    const before = await anchorOffset();
    const beforeY = (await anchor.boundingBox())!.y;

    // Submit the active form without Playwright scrolling the Save button into view.
    await transcript.locator("form.messageEditor").evaluate(form => (form as HTMLFormElement).requestSubmit());
    await expect(transcript.locator("textarea")).toHaveAttribute("readonly", "");
    const offsets = transcript.evaluate(async pane => {
      const row = pane.querySelector('[data-turn-anchor="keep-12"]')!;
      const frames = [];
      for (let index = 0; index < 25; index++) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        frames.push({
          top: row.getBoundingClientRect().top,
          paneOpacity: Number(getComputedStyle(pane).opacity),
          rowOpacity: Number(getComputedStyle(row).opacity),
        });
      }
      return frames;
    });
    response.resolve();
    await expect(transcript.locator("textarea")).toHaveCount(0);
    await expect(transcript).toContainText(edited);
    expect(Math.abs((await anchorOffset()) - before)).toBeLessThanOrEqual(1);

    const frames = await offsets;
    expect(Math.max(...frames.map(frame => Math.abs(frame.top - beforeY)))).toBeLessThanOrEqual(1);
    expect(frames.every(frame => frame.paneOpacity === 1 && frame.rowOpacity === 1)).toBe(true);
    await expect(page.locator(".writingDesk textarea")).toBeFocused();
  });
}
