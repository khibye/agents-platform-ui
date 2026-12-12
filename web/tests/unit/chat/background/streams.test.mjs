import assert from "node:assert/strict";
import test from "node:test";
import { RunConnections } from "../../../../src/services/chat/streams/connections.js";

const old = { id: "thread", runId: "old", state: "running" };
async function* finished() {}

test("a background terminal snapshot follows the next queued run without requiring selection", async () => {
  const next = { ...old, runId: "next" };
  const calls = [];
  const api = {
    watch: async (row) => {
      calls.push(row.runId);
      return row.runId === "old" ? finished() : hanging();
    },
    get: async () => next,
  };
  async function* hanging() {
    await new Promise(() => {});
  }
  const cache = {
    acceptExisting: (row) => {
      assert.equal(row, next);
      return true;
    },
    notify() {},
  };
  const streams = new RunConnections(api, cache, assert.fail);
  await streams.watch(old);
  assert.deepEqual(calls, ["old", "next"]);
  assert.equal(streams.watching(old.id, next.runId), true);
  streams.close();
});

for (const accepted of [true, false]) {
  test(`a clean stream end cannot spin on the same run or follow a removed row (accepted=${accepted})`, async () => {
    let watches = 0;
    const api = {
      watch: async () => {
        watches++;
        return finished();
      },
      get: async () => (accepted ? old : { ...old, runId: "removed-next" }),
    };
    const cache = { acceptExisting: () => accepted, notify() {} };
    const streams = new RunConnections(api, cache, assert.fail);
    await streams.watch(old);
    assert.equal(watches, 1);
    assert.equal(streams.watching(old.id, old.runId), false);
  });
}
