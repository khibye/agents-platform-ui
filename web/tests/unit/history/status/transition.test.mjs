import assert from "node:assert/strict";
import test from "node:test";
import {
  finishedInView,
  rowTransition,
} from "../../../../src/conversation/history/rows/status/transition.js";
import { ThreadCache } from "../../../../src/services/chat/cache/thread-cache.ts";
import { snapshot } from "../../../../src/services/chat/schema/snapshot.ts";
import { summary } from "../../../../src/services/chat/cache/index.ts";
import { streamEvent } from "../../../../src/services/chat/streams/event.ts";

const thread = {
  id: "chat",
  agent_id: "books",
  title: "Orders",
  last_message_at: 12,
  messages: [],
  queue: [],
  queue_revision: 0,
  revision: 2,
  cursor: 3,
  run: { id: "run", status: "running" },
};
const done = {
  ...thread,
  revision: 3,
  cursor: 4,
  run: { id: "run", status: "completed" },
};

test("the cache accepts exactly one visible completion despite stale events and a follow-up snapshot", () => {
  const cache = new ThreadCache();
  let previous,
    count = 0;
  cache.subscribe(() => {
    const [row] = cache.read();
    if (finishedInView(previous, row)) count++;
    previous = row;
  });
  cache.accept(snapshot(thread));
  const final = streamEvent({
    x_tact: {
      type: "final",
      version: 1,
      thread_id: thread.id,
      run_id: thread.run.id,
      cursor: 4,
      payload: {
        sections: [{ order: 1, content: "Ready", evidences: [] }],
        unresolved: [],
      },
    },
  });
  cache.apply({ ...final, run: "stale" });
  cache.apply({ ...final, thread: "other" });
  cache.apply({ ...final, cursor: 3 });
  assert.equal(count, 0);
  cache.apply(final);
  assert.equal(count, 1);
  cache.apply(final);
  cache.accept(snapshot(done));
  cache.notify();
  assert.equal(count, 1);
});

test("fresh details, remounts, pagination and replaced runs cannot replay completion", () => {
  const running = snapshot(thread);
  const complete = snapshot(done);
  for (const previous of [
    null,
    summary(thread),
    complete,
    { ...running, id: "other" },
    { ...running, runId: "other" },
  ])
    assert.equal(finishedInView(previous, complete), false);
  assert.equal(finishedInView(complete, { ...complete, turns: [] }), false);
  assert.equal(finishedInView(running, complete), true);
  assert.equal(finishedInView(summary(thread), summary(done)), true);
});

test("only a successful running to completed transition can show the check", () => {
  for (const state of ["idle", "running", "approval", "stopped", "failed"]) {
    assert.equal(
      finishedInView(snapshot(thread), { ...snapshot(thread), state }),
      false,
    );
    if (state !== "running")
      assert.equal(
        finishedInView({ ...snapshot(thread), state }, snapshot(done)),
        false,
      );
  }
});

test("detail loading and older pages preserve a current check without resetting or replaying its timer", () => {
  const busy = rowTransition(null, summary(thread));
  const ready = rowTransition(busy, summary(done));
  assert.equal(ready.ready, true);
  assert.equal(rowTransition(ready, snapshot(done)), ready);
  const expired = { ...ready, ready: false };
  assert.equal(rowTransition(expired, snapshot(done)), expired);
  assert.equal(rowTransition(ready, snapshot(thread)).ready, false);
  assert.equal(rowTransition(null, snapshot(done)).ready, false);
  const loaded = rowTransition(busy, snapshot(thread));
  assert.equal(rowTransition(loaded, snapshot(done)).ready, true);
});
