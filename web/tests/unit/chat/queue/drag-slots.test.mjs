import assert from 'node:assert/strict';
import test from 'node:test';
import { DragSlots } from '../../../../src/conversation/compose/queue/reorder/pointer/slots/track.ts';

test('the leading edge changes slots after 8 pixels and ignores small reversals', () => {
  const rows = [
    { id: 'a', top: 0, bottom: 37 },
    { id: 'b', top: 37, bottom: 112 },
    { id: 'c', top: 112, bottom: 240 },
    { id: 'd', top: 240, bottom: 275 },
  ];
  const slots = new DragSlots(rows, 1);
  for (const [delta, id] of [[7, 'b'], [8, 'c'], [6, 'c'], [4, 'b'], [-8, 'a'], [-6, 'a'], [-4, 'b'], [136, 'd'], [130, 'c'], [-200, 'a']]) {
    assert.equal(slots.target(delta), id);
  }
});
