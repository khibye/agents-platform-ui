import assert from "node:assert/strict";
import test from "node:test";
import { snapshot } from "../../../../src/services/chat/schema/snapshot.ts";
import { ThreadCache } from "../../../../src/services/chat/cache/thread-cache.ts";
import { readerIndex } from "../../../../src/chat/navigation/rail/turn-index.ts";
import { captureReplacementAnchors } from "../../../../src/chat/navigation/paging/anchors.ts";
import {
  expectArrival,
  takeArrival,
  cancelArrival,
} from "../../../../src/conversation/transcript/arrival/intent.js";

function block(start, end, revision = 1, generation = 0) {
  return snapshot({
    id: "thread",
    title: "Chat",
    agent_id: "books",
    last_message_at: 0,
    queue: [],
    queue_revision: 0,
    cursor: revision,
    revision,
    messages: Array.from({ length: end - start + 1 }, (_, i) => ({
      id: "m" + (start + i),
      role: (start + i) % 2 ? "user" : "assistant",
      content: "Message " + (start + i),
      position: start + i,
    })),
    message_page: {
      generation,
      total: 100,
      has_before: start > 1,
      has_after: end < 100,
      start_cursor: "c" + start,
      end_cursor: "c" + end,
      next_before: start > 1 ? "c" + start : null,
      next_after: end < 100 ? "c" + end : null,
    },
    message_index: Array.from({ length: 50 }, (_, i) => ({
      id: "m" + (i * 2 + 1),
      preview: "Prompt " + i,
      position: i * 2 + 1,
    })),
  });
}

test("the rail index is independent of the latest loaded response bodies", () => {
  const latest = block(61, 100);
  assert.equal(latest.turns.length, 40);
  assert.equal(latest.messageIndex.length, 50);
  assert.equal(latest.turns[0].position, 61);
  assert.equal(latest.messagePage.startCursor, "c61");
});

test("older pages merge immutably without losing new streamed content or duplicating overlap", () => {
  const cache = new ThreadCache();
  const latest = block(61, 100, 5);
  cache.accept(latest);
  assert.equal(
    cache.acceptPage("thread", block(21, 60, 4), { before: "c61" }),
    true,
  );
  assert.equal(cache.read()[0].revision, 5);
  assert.equal(cache.read()[0].turns.length, 80);
  cache.acceptPage("thread", block(41, 80, 4), { around: "m61" });
  assert.equal(cache.read()[0].turns.length, 80);
  assert.equal(latest.turns.length, 40);
  cache.accept(block(65, 100, 6));
  assert.equal(cache.read()[0].turns[0].position, 21);
});

test("superseded history generations reset loaded chunks and reject late page responses", () => {
  const cache = new ThreadCache();
  cache.accept(block(61, 100));
  cache.acceptPage("thread", block(1, 40), { around: "m1" });
  cache.accept(block(81, 100, 2, 1));
  assert.equal(cache.read()[0].turns.length, 20);
  assert.equal(
    cache.acceptPage("thread", block(1, 40, 1, 0), { around: "m1" }),
    false,
  );
  assert.equal(cache.read()[0].turns.length, 20);
});

test("a page bridging disjoint chunks removes both loading gaps", () => {
  const cache = new ThreadCache();
  cache.accept(block(81, 100));
  cache.acceptPage("thread", block(1, 40), { around: "m1" });
  assert.equal(cache.read()[0].messageWindows.length, 2);
  cache.acceptPage("thread", block(41, 80), { before: "c81" });
  assert.equal(cache.read()[0].messageWindows.length, 1);
});

test("a rejected old-generation page never captures a replacement reader anchor", () => {
  const cache = new ThreadCache();
  cache.accept(block(81, 100, 2, 1));
  let captures = 0;
  assert.equal(
    cache.acceptPage(
      "thread",
      block(1, 40, 1, 0),
      { around: "m1" },
      () => captures++,
    ),
    false,
  );
  assert.equal(captures, 0);
  assert.equal(
    cache.acceptPage(
      "thread",
      block(41, 80, 2, 1),
      { before: "c81" },
      () => captures++,
    ),
    true,
  );
  assert.equal(captures, 1);
});

test("replaced history anchors at the visible turn or its nearest retained predecessors", () => {
  const nodes = [-190, -120, -30, 170].map((top, index) => ({
    getBoundingClientRect: () => ({ top, bottom: top + 90 }),
    hasAttribute: () => true,
    getAttribute: () => `turn-${index}`,
  }));
  const pane = {
    scrollHeight: 750,
    scrollTop: 300,
    clientHeight: 200,
    getBoundingClientRect: () => ({ top: 0, bottom: 200 }),
    querySelectorAll: () => nodes,
  };
  assert.deepEqual(
    captureReplacementAnchors(pane).map(({ key, offset }) => [key, offset]),
    [["turn-2", -30], ["turn-1", 0], ["turn-0", 0]],
  );
  assert.deepEqual(captureReplacementAnchors({ ...pane, scrollTop: 550 }), []);
});

test("loaded rail previews keep complete prompt and answer snippets while unloaded entries stay lightweight", () => {
  const chat = block(61, 100);
  const rows = readerIndex(chat, "Unresolved");
  assert.equal(rows.length, 50);
  assert.equal(rows[0].prompt, "Prompt 0");
  assert.equal(rows[0].reply, "");
  assert.equal(rows[30].prompt, "Message 61");
  assert.equal(rows[30].reply, "Message 62");
});

test("a first-send arrival intent survives a draft-to-saved remount and is consumed once", () => {
  expectArrival("saved", undefined);
  assert.equal(takeArrival("saved", "first-user"), true);
  assert.equal(takeArrival("saved", "first-user"), false);
  expectArrival("existing", "old-user");
  assert.equal(takeArrival("existing", "old-user"), false);
  assert.equal(takeArrival("existing", "new-user"), true);
  expectArrival("failed", undefined);
  cancelArrival("failed");
  assert.equal(takeArrival("failed", "unexpected"), false);
});

test('a rail preview never borrows an unrelated answer across an unloaded message gap', () => {
  const chat = { ...block(1, 3), turns: [...block(1, 3).turns, ...block(80, 100).turns],
    messageWindows: [{ first: 1, last: 3 }, { first: 80, last: 100 }] };
  const rows = readerIndex(chat, 'Unresolved');
  assert.equal(rows.find(row => row.key === 'm3').reply, '');
  assert.equal(rows.find(row => row.key === 'm1').reply, 'Message 2');
  assert.equal(rows.find(row => row.key === 'm81').reply, 'Message 82');
});
