import assert from "node:assert/strict";
import test from "node:test";
import { runAnnouncement } from "../../../src/conversation/transcript/activity/announcement/message.ts";

const t = (key) => key;
test("a live run announces progress updates once, regardless of the streaming text", () => {
  const run = {
    state: "running",
    progress: ["Checking inventory"],
    partial: "",
  };
  assert.equal(runAnnouncement(run, t), "Checking inventory");
  assert.equal(
    runAnnouncement({ ...run, partial: "Four cop" }, t),
    "Checking inventory",
  );
});
test("a completed turn, approval and stopped run have discrete announcements", () => {
  for (const [state, key] of Object.entries({
    completed: "chat:run.completed",
    approval: "chat:approval.required",
    stopped: "chat:run.stopped",
  })) {
    assert.equal(
      runAnnouncement({ state, progress: ["Checking inventory"] }, t),
      key,
    );
  }
});

test("initial and generic waiting notices share one localized announcement", () => {
  for (const progress of [
    [],
    ["Working on your request."],
    ["הבקשה שלך בטיפול."],
  ]) {
    assert.equal(
      runAnnouncement({ state: "running", progress }, t),
      "chat:run.working",
    );
  }
});
