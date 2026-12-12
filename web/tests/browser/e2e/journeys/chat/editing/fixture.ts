import { expect, type Page } from "@playwright/test";
import { showCandidate, snapshot } from "../../../support/control-snapshot";
import { holdReply } from "../../reader-follow/pending/arrival/stream";

export const documentKeys =
  process.platform === "darwin"
    ? { start: "Meta+ArrowUp", end: "Meta+ArrowDown" }
    : { start: "Control+Home", end: "Control+End" };

export function editableThread(queued = false) {
  const base = snapshot("stopped", null);
  return {
    ...base,
    queue: queued ? base.queue : [],
    revision: 7,
    run: { ...base.run, version: 2 },
    messages: [
      {
        id: "prompt",
        role: "user",
        content: "Check the Central branch",
        can_edit: true,
      },
      {
        id: "answer",
        role: "assistant",
        content: "The original answer.",
        can_edit: false,
      },
    ],
  };
}

export async function openEditorThread(
  page: Page,
  language = "en",
  queued = false,
) {
  await holdReply(page);
  const thread = editableThread(queued);
  await showCandidate(page, thread, {
    language,
    appearance: language === "he" ? "dark" : "light",
  });
  await expect(page.locator(".userMessageText")).toHaveText(
    "Check the Central branch",
  );
  await expect(
    page.getByRole("button", {
      name: language === "he" ? "עריכת הודעה" : "Edit message",
      exact: true,
    }),
  ).toHaveCount(1);
  return thread;
}

export function editedThread(
  thread: ReturnType<typeof editableThread>,
  text: string,
) {
  return {
    ...thread,
    revision: 8,
    queue_paused:
      Boolean("queue_paused" in thread && thread.queue_paused) ||
      thread.queue.length > 0,
    cursor: 0,
    messages: [
      { id: "edited-prompt", role: "user", content: text, can_edit: true },
    ],
    run: { ...thread.run, id: "edited-run", status: "running", version: 1 },
  };
}
