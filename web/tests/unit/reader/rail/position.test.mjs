import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture } from './pane.mjs';

test('native smooth travel never selects intermediate turns and manual reading resumes', async (t) => {
  const { jump, calls, updates, frame, pane } = fixture(t);
  await jump(2);
  assert.deepEqual(calls, [{ top: 200, behavior: 'smooth' }]);
  pane.dispatchEvent(new Event('scrollend'));
  for (const offset of [742, 638, 528, 403, 319, 251, 200]) frame(offset);
  pane.dispatchEvent(new Event('scrollend'));
  assert.deepEqual(updates, [9]);
  frame(310);
  assert.deepEqual(updates, [9, 3]);
});

test('reduced motion retains an explicitly chosen penultimate turn at a shared bottom', async (t) => {
  const { jump, calls, updates, frame } = fixture(t, true);
  await jump(8);
  frame(800);
  assert.deepEqual(calls, [{ top: 800, behavior: 'instant' }]);
  assert.deepEqual(updates, [9]);
  frame(610);
  assert.equal(updates.at(-1), 6);
});

test('unloaded targets stay selected during page insertion and the nearby smooth approach', async (t) => {
  const { jump, loaded, frame, updates, calls } = fixture(t);
  await jump(0, async (key) => {
    frame(400);
    loaded.add(key);
    return true;
  });
  assert.deepEqual(calls, [{ top: 0, behavior: 'smooth' }]);
  for (const offset of [100, 83, 37, 0]) frame(offset);
  assert.deepEqual(updates, [9]);
});

for (const [type, fields] of [
  ['wheel', { deltaY: -80 }],
  ['keydown', { key: 'PageUp' }],
  ['pointerdown', {}],
]) {
  test(type + ' input cancels pending history jumps before the target arrives', async (t) => {
    const { jump, loaded, pane, calls, updates, frame } = fixture(t);
    await jump(0, async (key) => {
      pane.dispatchEvent(Object.assign(new Event(type), fields));
      frame(354);
      loaded.add(key);
      return true;
    });
    assert.deepEqual(calls, []);
    assert.equal(updates.at(-1), 3);
  });
}

test('failed loading restores reading and a stale response cannot release a newer jump', async (t) => {
  const { jump, calls, updates, frame } = fixture(t);
  await jump(0, async () => false);
  frame(600);
  assert.equal(updates.at(-1), 6);
  const pending = Promise.withResolvers();
  const first = jump(0, () => pending.promise);
  await jump(1);
  pending.resolve(false);
  await first;
  frame(405);
  assert.deepEqual(calls, [{ top: 100, behavior: 'smooth' }]);
  assert.equal(updates.at(-1), 6);
});
