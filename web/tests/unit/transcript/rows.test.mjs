import assert from "node:assert/strict";
import test from "node:test";
import { transcriptRows } from "../../../src/conversation/transcript/model/rows.ts";

const question = { key: "prompt", user: "Is it available?" };
const answer = { key: "stored", answer: "Yes." };
test("stream, final event and hydrated rows share one assistant identity", () => {
  const live = transcriptRows([question], true);
  const finished = transcriptRows([question, answer], false);
  const hydrated = transcriptRows(
    [question, { ...answer, key: "server" }],
    false,
  );
  assert.equal(live.at(-1).key, finished.at(-1).key);
  assert.deepEqual(
    finished.map((item) => item.key),
    hydrated.map((item) => item.key),
  );
  assert.equal(transcriptRows([question, answer], true).length, 2);
  assert.equal(transcriptRows([], false).length, 0);
});
test("a steered prompt starts a separate response and keeps the prior assistant", () => {
  const steered = { key: "steer", user: "Use another branch" };
  const rows = transcriptRows([question, answer, steered], true);
  assert.deepEqual(
    rows.map(({ kind }) => kind),
    ["user", "assistant", "user", "assistant"],
  );
  assert.equal(new Set(rows.map(({ key }) => key)).size, 4);
});
