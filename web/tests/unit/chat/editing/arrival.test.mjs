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
import { stepToLatest } from "../../../../src/conversation/transcript/reading/trajectory/step.js";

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

test("an accepted edit owns its entrance while explicit first-send intent still reveals", () => {
  const previous = [{ key: "original", user: "One" }];
  assert.equal(isArrival("editing", "replacement", previous, true), false);
  expectArrival("delivering", "original");
  assert.equal(isArrival("delivering", "replacement", previous, true), true);
  takeArrival("delivering", "replacement");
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
    assert.fail,
  );
  callbacks.shift()();
  assert.equal(hasArrival("reduced", "one"), false);
});

test("leaving before a frame cancels the pending entrance", (t) => {
  const callbacks = frameClock(t);
  const cancel = scheduleArrival(() => null, assert.fail, assert.fail);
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
    () => ({ distance: 12 }),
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

test("a newly mounted message enters as soon as it reaches the visible transcript", (t) => {
  const callbacks = frameClock(t);
  const attributes = new Set();
  let state = "waiting";
  let reveals = 0;
  const node = {
    isConnected: true,
    setAttribute: name => attributes.add(name),
    removeAttribute: name => attributes.delete(name),
    animate: () => ({ finished: Promise.resolve() }),
  };
  scheduleArrival(() => node, () => reveals++, () => state);
  callbacks.shift()();
  assert.equal(reveals, 0);
  assert.equal(attributes.size, 0);
  state = { distance: 12 };
  callbacks.shift()();
  assert.equal(reveals, 1);
  assert.equal(attributes.has("data-arriving-message"), true);
  assert.equal(callbacks.length, 0);
});

test("the scroll carries its velocity into a growing transcript and settles at the new edge", () => {
  let position = { top: 0, velocity: 0 };
  for (let frame = 0; frame < 6; frame++) position = stepToLatest(position, 500, 16);
  const before = position;
  position = stepToLatest(position, 650, 16);
  assert.ok(position.top - before.top > 30);
  assert.ok(position.velocity > 0);
  for (let frame = 0; frame < 40; frame++) {
    const next = stepToLatest(position, 650, 16);
    assert.ok(next.top >= position.top && next.top <= 650);
    position = next;
  }
  assert.deepEqual(position, { top: 650, velocity: 0, acceleration: 0 });
});

test("a send eases into motion without an abrupt first frame", () => {
  let state = { top: 0, velocity: 0, acceleration: 0 };
  state = stepToLatest(state, 550, 16);
  const firstTravel = state.top;
  state = stepToLatest(state, 550, 16);
  assert.ok(firstTravel > 0 && firstTravel < 15, `first-frame travel: ${firstTravel}px`);
  assert.ok(state.top - firstTravel > firstTravel, "the glide is still easing in");
});
