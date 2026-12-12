import assert from 'node:assert/strict';
import test from 'node:test';
import { countAt } from '../../../src/ui/motion/count/steps.ts';

test('count transitions progress monotonically in either direction and finish by 180ms', () => {
  for (const [start, finish] of [[1, 8], [8, 1]]) {
    const samples = [0, 30, 90, 150, 180, 210].map(time => countAt(start, finish, time));
    assert.equal(samples[0], start);
    assert.equal(samples.at(-2), finish);
    assert.equal(samples.at(-1), finish);
    assert.ok(samples[2] !== start && samples[2] !== finish);
    assert.deepEqual(samples, [...samples].sort((a, b) => Math.sign(finish - start) * (a - b)));
  }
});
