import assert from 'node:assert/strict';
import test from 'node:test';
import { ReorderRows } from '../../../src/ui/motion/ReorderRows.js';

test('a reorder reads interrupted visual positions before cancelling motion and remeasuring', t => {
  const prior = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: false });
  t.after(() => {
    if (prior) globalThis.matchMedia = prior;
    else delete globalThis.matchMedia;
  });
  const oldProps = { items: [{ id: 'a' }, { id: 'b' }] };
  const nextProps = { items: [...oldProps.items].reverse() };
  const component = new ReorderRows(nextProps);
  let top = 12;
  let keyframes;
  const row = {
    getBoundingClientRect: () => ({ top }),
    animate: frames => { keyframes = frames; return { cancel() {} }; },
  };
  component.rows.set('a', row);
  component.animations.set(row, { cancel: () => { top = 40; } });
  const snapshot = component.getSnapshotBeforeUpdate(oldProps);
  component.componentDidUpdate(oldProps, null, snapshot);
  assert.equal(keyframes[0].translate, '0 -28px');
  assert.equal(keyframes[1].translate, '0 0');
  assert.equal(component.getSnapshotBeforeUpdate(nextProps), null);
});
