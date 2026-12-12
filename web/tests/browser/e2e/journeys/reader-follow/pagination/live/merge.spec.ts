import { expect, test } from "../../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../../support/control-snapshot";
import { holdReply } from "../../../reader-follow/pending/arrival/stream";

function pageMessages(first: number, last: number) {
  return Array.from({ length: last - first + 1 }, (_, i) => ({
    id: "message-" + (first + i),
    role: (first + i) % 2 ? "user" : "assistant",
    content: "Message " + (first + i),
    position: first + i,
    can_edit: false,
  }));
}
function metadata(first: number, last: number, generation = 0) {
  return {
    generation,
    total: 101,
    start_cursor: "c" + first,
    end_cursor: "c" + last,
    has_before: first > 1,
    has_after: last < 101,
    next_before: first > 1 ? "c" + first : null,
    next_after: last < 101 ? "c" + last : null,
  };
}

test("an older page retains live streamed text and restores the visible message ID, not a height delta", async ({
  page,
}) => {
  await holdReply(page);
  const thread = {
    ...snapshot("running", null),
    revision: 5,
    messages: pageMessages(62, 101),
    message_page: metadata(62, 101),
    message_index: Array.from({ length: 51 }, (_, i) => ({
      id: "message-" + (i * 2 + 1),
      position: i * 2 + 1,
      preview: "Prompt " + i,
    })),
  };
  await showCandidate(page, thread);
  await expect(page.locator('[data-turn-anchor="message-101"]')).toBeVisible();
  const release = Promise.withResolvers<void>();
  let requested = false;
  await page.route(
    "**/v1/threads/control-fixture/messages?*",
    async (route) => {
      requested = true;
      await release.promise;
      await route.fulfill({
        json: {
          thread_id: thread.id,
          revision: 5,
          messages: pageMessages(22, 61),
          page: metadata(22, 61),
        },
      });
    },
  );
  await page.locator(".transcript").evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect.poll(() => requested).toBe(true);
  const original = page.locator('[data-message-anchor="message-62"]');
  const before = (await original.boundingBox())!.y;
  await page.evaluate(() =>
    window.emitActivityEvent!({
      choices: [{ delta: { content: "A live partial answer." } }],
      x_tact: {
        version: 1,
        type: "delta",
        thread_id: "control-fixture",
        run_id: "run-fixture",
        cursor: 1,
      },
    }),
  );
  release.resolve();
  await expect(page.locator(".question")).toHaveCount(40);
  expect(
    Math.abs((await original.boundingBox())!.y - before),
  ).toBeLessThanOrEqual(1);
  await expect(page.locator(".answer").last()).toHaveText(
    "A live partial answer.",
  );
  await expect(page.locator(".question")).toHaveCount(40);
});
