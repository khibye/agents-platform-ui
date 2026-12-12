import assert from "node:assert/strict";
import test from "node:test";
import { snapshot } from "../../../../src/services/chat/schema/snapshot.ts";
import { threadCommands } from "../../../../src/services/chat/session/requests/thread-commands.js";
import { messageEditKeyboard } from "../../../../src/conversation/transcript/messages/editing/keyboard.js";

const raw = {
  id: "chat",
  title: "Chat",
  agent_id: "books",
  last_message_at: 0,
  queue_revision: 0,
  cursor: 0,
  queue: [],
  messages: [],
};

test("message editing fails closed unless the server explicitly authorizes this user message", () => {
  const chat = snapshot({
    ...raw,
    messages: [
      { id: "missing", role: "user", content: "Old server" },
      { id: "allowed", role: "user", content: "Read only", can_edit: true },
      {
        id: "denied",
        role: "user",
        content: "Dangerous tool ran",
        can_edit: false,
      },
      {
        id: "untrusted",
        role: "user",
        content: "Invalid capability",
        can_edit: "true",
      },
    ],
  });
  assert.deepEqual(
    chat.turns.map((turn) => turn.canEdit),
    [false, true, false, false],
  );
});

test("editing leaves saved turns untouched until acknowledgement, then follows the replacement run", async () => {
  const old = snapshot({
    ...raw,
    messages: [
      { id: "old", role: "user", content: "Original", can_edit: true },
    ],
  });
  const next = snapshot({
    ...raw,
    revision: 1,
    messages: [{ id: "new", role: "user", content: "Edited", can_edit: true }],
    run: { id: "new-run", status: "running", version: 1 },
  });
  let acknowledge;
  const pending = new Promise((resolve) => {
    acknowledge = resolve;
  });
  const calls = [];
  const api = {
    editMessage: async (...args) => {
      calls.push(args);
      await pending;
      return next;
    },
  };
  const cache = {
    acceptExisting: (value) => {
      calls.push(["accept", value]);
      return true;
    },
  };
  const streams = {
    detach: (id) => calls.push(["detach", id]),
    watch: (value) => calls.push(["watch", value]),
  };
  const result = threadCommands(api, cache, streams).editMessage(
    old,
    "old",
    "Edited",
    "he",
  );
  assert.equal(old.turns[0].user, "Original");
  assert.deepEqual(calls, [[old, "old", "Edited", "he"]]);
  acknowledge();
  await result;
  assert.deepEqual(calls.slice(1), [
    ["accept", next],
    ["detach", old.id],
    ["watch", next],
  ]);
});

test("acknowledged edits cannot restart background streams for removed rows or inactive snapshots", async () => {
  for (const [accepted, state] of [
    [false, "running"],
    [true, "completed"],
  ]) {
    const next = { id: "removed", state };
    const calls = [];
    const streams = {
      detach: (id) => calls.push(id),
      watch: () => assert.fail("No running cached row to follow"),
    };
    await threadCommands(
      { editMessage: async () => next },
      { acceptExisting: () => accepted },
      streams,
    ).editMessage(next, "prompt", "Edited", "en");
    assert.deepEqual(calls, accepted ? ["removed"] : []);
  }
});

test("rejected edits retain the original stream and cached transcript", async () => {
  const error = new Error("stale");
  const api = {
    editMessage: async () => {
      throw error;
    },
  };
  const unexpected = () =>
    assert.fail("An unacknowledged edit cannot replace state");
  await assert.rejects(
    threadCommands(
      api,
      { acceptExisting: unexpected },
      { detach: unexpected },
    ).editMessage({}, "message", "Edited", "en"),
    error,
  );
});

test("editing reserves composition keys for IME and plain Enter for multiline text", () => {
  const keyboard = messageEditKeyboard(assert.fail, assert.fail);
  for (const event of [
    { key: "Escape", nativeEvent: { isComposing: true } },
    { key: "Enter", ctrlKey: true, nativeEvent: { keyCode: 229 } },
    { key: "Enter", nativeEvent: {} },
  ])
    keyboard({ ...event, preventDefault: assert.fail });
});
