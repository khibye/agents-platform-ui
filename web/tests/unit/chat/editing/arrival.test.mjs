import assert from "node:assert/strict";
import test from "node:test";
import {
  expectArrival,
  hasArrival,
  isArrival,
  latestUserKey,
  takeArrival,
} from "../../../../src/conversation/transcript/arrival/intent.js";
import { scheduleArrival } from "../../../../src/conversation/transcript/arrival/play.js";

test("checking readiness cannot consume a first-send intent before its message element exists", () => {
  expectArrival("mounting", undefined);
  assert.equal(hasArrival("mounting", "first"), true);
  assert.equal(hasArrival("mounting", "first"), true);
  assert.equal(takeArrival("mounting", "first"), true);
  assert.equal(hasArrival("mounting", "first"), false);
});

test("loading history, prepending pages and receiving answers cannot replay user arrivals", () => {
  const first = { key: "first", user: "One" };
  const second = { key: "second", user: "Two" };
  const index = [first, second];
  const current = latestUserKey(index, [second]);
  assert.equal(isArrival("history", current, null), false);
  assert.equal(latestUserKey(index, [first]), current);
  assert.equal(isArrival("history", latestUserKey(index, index), index), false);
  assert.equal(isArrival("history", first.key, index), false);
  const answered = [...index, { key: "answer", answer: "Reply" }];
  assert.equal(latestUserKey(null, answered), current);
  assert.equal(isArrival("history", current, answered), false);
  assert.equal(isArrival("history", "steered", answered), true);
  assert.equal(
    isArrival("history", "queued", [...answered, { key: "steered" }]),
    true,
  );
});

function frameClock(t, staticMode = false) {
  const original = {
    raf: globalThis.requestAnimationFrame,
    cancel: globalThis.cancelAnimationFrame,
    media: globalThis.matchMedia,
  };
  const callbacks = [];
  globalThis.requestAnimationFrame = (callback) => {
    callbacks.push(callback);
    return callbacks.length;
  };
  globalThis.cancelAnimationFrame = (id) => callbacks.splice(id - 1, 1);
  globalThis.matchMedia = () => ({ matches: staticMode });
  t.after(() => {
    globalThis.requestAnimationFrame = original.raf;
    globalThis.cancelAnimationFrame = original.cancel;
    globalThis.matchMedia = original.media;
  });
  return callbacks;
}

test("reduced motion consumes a connected arrival without playing an animation", (t) => {
  const callbacks = frameClock(t, true);
  expectArrival("reduced");
  scheduleArrival(
    () => ({ isConnected: true, animate: assert.fail }),
    () => takeArrival("reduced", "one"),
  );
  callbacks.shift()();
  assert.equal(hasArrival("reduced", "one"), false);
});

test("leaving before a frame cancels the pending entrance", (t) => {
  const callbacks = frameClock(t);
  const cancel = scheduleArrival(assert.fail, assert.fail);
  cancel();
  assert.equal(callbacks.length, 0);
});

test("arrival waits for a connected message and starts its actual frame animation once", (t) => {
  const callbacks = frameClock(t);
  let node,
    starts = 0,
    animations = 0;
  scheduleArrival(
    () => node,
    () => starts++,
  );
  callbacks.shift()();
  assert.equal(starts, 0);
  node = {
    isConnected: true,
    setAttribute() {},
    removeAttribute() {},
    animate(frames, options) {
      animations++;
      assert.equal(options.duration, 220);
      assert.equal(frames[0].transform, "translateY(12px)");
      return { finished: Promise.resolve() };
    },
  };
  callbacks.shift()();
  assert.equal(starts, 1);
  assert.equal(animations, 1);
  assert.equal(callbacks.length, 0);
});
