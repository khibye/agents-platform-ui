import assert from 'node:assert/strict';
import test from 'node:test';
import { displacement } from '../../../../src/conversation/compose/queue/reorder/motion/layout.ts';

const rows = [{top: 2, height: 34}, {top: 36, height: 84}, {top: 120, height: 52}];
const shifts = (from, to) => rows.map((_, index) => displacement(rows, from, to, index));

test('variable height neighbors make room for the lifted row in both directions', () => {
  assert.deepEqual(shifts(0, 2), [136, -34, -34]);
  assert.deepEqual(shifts(2, 0), [52, 52, -118]);
  assert.deepEqual(shifts(1, 0), [84, -34, 0]);
  assert.deepEqual(shifts(1, 1), [0, 0, 0]);
});
