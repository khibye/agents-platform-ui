import assert from 'node:assert/strict';
import test from 'node:test';
import { moveCommand, keyboardIndex } from '../../../../src/conversation/compose/queue/reorder/model/order.ts';

test('commands address the full saved order including an item currently in the composer', () => {
  const ids = ['a', 'edited', 'b', 'c'];
  assert.deepEqual(moveCommand(ids, 'a', 'b'), { action: 'move', id: 'a', index: 2 });
  for (const [from, to] of [['a', 'a'], ['missing', 'a'], ['c', 'missing']])
    assert.equal(moveCommand(ids, from, to), null);
});
test('keyboard moves are clamped to visible destinations', () => {
  assert.equal(keyboardIndex('ArrowUp', 0, 4), 0);
  assert.equal(keyboardIndex('ArrowDown', 2, 4), 3);
  assert.equal(keyboardIndex('End', 0, 4), 3);
  assert.equal(keyboardIndex('Home', 3, 4), 0);
  assert.equal(keyboardIndex('Tab', 1, 4), null);
});
