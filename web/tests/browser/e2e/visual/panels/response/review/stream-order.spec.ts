import type { Page } from "@playwright/test";
import { expect, test } from "../../../../../../coverage/fixture";
import { holdReply } from "../../../../journeys/reader-follow/pending/arrival/stream";
import { showCandidate, snapshot } from "../../../../support/control-snapshot";

const before = [
  "Using the bookstore tool search_books.",
  "Using the bookstore tool reserve_book.",
];
const later = "Using the bookstore tool get_inventory.";
const answer = "No reservation was made.";
const receipt = {
  at: before.length,
  outcome: "rejected",
  tool: "reserve_book",
};

function publish(
  page: Page,
  cursor: number,
  type: string,
  payload: object,
  delta = {},
) {
  return page.evaluate((event) => window.emitActivityEvent!(event), {
    choices: [{ delta }],
    x_tact: {
      version: 1,
      cursor,
      type,
      payload,
      thread_id: "control-fixture",
      run_id: "run-fixture",
    },
  });
}

test("a live rejection stays between its reservation and subsequent inventory check", async ({
  page,
}) => {
  const thread = snapshot("running", null);
  const active = { ...thread, run: { ...thread.run, progress: before } };
  await holdReply(page);
  await showCandidate(page, active);
  await page.waitForFunction(() => Boolean(window.emitActivityEvent));
  await publish(page, 1, "tool_decision", receipt);
  const toggle = page.locator(".activityToggle");
  const hint = toggle.locator('.liveHint > [aria-hidden="false"]');
  await expect(hint).toHaveText("Tool action rejected");
  await toggle.click();
  await expect(hint).toHaveText("Run activity");
  const rows = page.locator(".timeline li");
  const reviewed = [
    /Search the book catalog/,
    /Request a reservation/,
    /Tool action rejected/,
  ];
  await expect(rows).toHaveText(reviewed);
  await publish(page, 2, "progress", {}, { reasoning_content: later });
  await expect(toggle).toContainText(/inventory/i);
  await expect(rows).toHaveText(reviewed);

  const result = {
    sections: [{ order: 1, content: answer, evidences: [] }],
    unresolved: [],
  };
  const message = {
    id: "done",
    role: "assistant",
    content: answer,
    result,
    progress: [...before, later],
    receipts: [receipt],
  };
  const saved = { ...thread, run: null, cursor: 3, messages: [message] };
  await page.route(
    (url) => url.pathname === "/v1/threads/control-fixture",
    (route) => route.fulfill({ json: saved }),
  );
  await publish(page, 3, "final", result);
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(page.locator(".answer").first()).toHaveText(answer);
    if ((await toggle.getAttribute("aria-expanded")) !== "true")
      await toggle.click();
    await expect(rows).toHaveText([...reviewed, /Check branch inventory/]);
  }
});
