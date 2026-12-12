import assert from 'node:assert/strict';
import test from 'node:test';
import { trackFolderDrag } from '../../../../src/conversation/history/folders/drag/pointer.js';

function simulate(action) {
  const events = new EventTarget();
  const emit = (type, fields) =>
    events.dispatchEvent(
      Object.assign(new Event(type, { cancelable: true }), { pointerId: 1, ...fields }),
    );
  const section = {
    contains: () => true,
    setAttribute() {},
    removeAttribute() {},
    scrollTop: 0,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 100 }),
  };
  const target = {
    dataset: { folderDrop: 'b' },
    matches: () => false,
    setAttribute() {
      this.active = true;
    },
    removeAttribute() {
      this.active = false;
    },
  };
  let frame;
  globalThis.window = events;
  globalThis.document = {
    querySelector: () => null,
    elementFromPoint: (x) => ({
      closest: (selector) => (selector.includes('history') ? section : x < 50 ? target : null),
    }),
  };
  globalThis.requestAnimationFrame = (callback) => {
    frame = callback;
    return 1;
  };
  globalThis.cancelAnimationFrame = () => {
    frame = null;
  };
  const finished = [];
  let state = {};
  let accepts = action !== 'invalid target';
  let checks = 0;
  const touch = action === 'early swipe';
  const origin = { pointerId: 1, clientX: 20, clientY: 20, pointerType: touch ? 'touch' : 'mouse' };
  trackFolderDrag(origin, {
    scroll: { current: section },
    activate: () => assert.ok(!touch),
    hover: () => {},
    finish: (id) => finished.push(id),
    snapshot: () => state,
    accepts: () => {
      checks++;
      return accepts;
    },
  });
  emit('pointermove', { clientX: 30, clientY: 95 });
  if (!touch) {
    frame();
    assert.equal(Boolean(target.active), action !== 'invalid target');
    assert.ok(section.scrollTop > 0);
    frame();
    assert.equal(checks, 1);
    if (action === 'target invalidated') {
      state = {};
      accepts = false;
      frame();
      assert.equal(checks, 2);
      assert.ok(!target.active);
    }
  }
  if (action === 'Escape') emit('keydown', { key: 'Escape' });
  if (action === 'blur' || action === 'pointercancel') emit(action);
  emit('pointerup', { clientX: action === 'release outside' ? 75 : 30, clientY: 95 });
  assert.deepEqual(finished, [action === 'drop' ? 'b' : undefined]);
  assert.ok(!target.active);
  assert.equal(frame, null);
}

for (const action of [
  'Escape',
  'blur',
  'pointercancel',
  'drop',
  'release outside',
  'invalid target',
  'target invalidated',
  'early swipe',
]) {
  test('folder pointer cleans up and finishes once on ' + action, async () => {
    try {
      simulate(action);
    } finally {
      await new Promise((resolve) => setTimeout(resolve, 0));
      for (const key of ['document', 'window', 'requestAnimationFrame', 'cancelAnimationFrame'])
        delete globalThis[key];
    }
  });
}
