import test from 'node:test';
import assert from 'node:assert/strict';
import { destinationView } from '../../../../src/conversation/folders/picker/tree/destinations.js';
const folders = [{ id: 'a', name: 'Research' }, { id: 'b', name: 'Plans', parentId: 'a' }, { id: 'c', name: 'Reading' }];
test('folder path search keeps the ancestors and expands only matching paths', () => {
  const view = destinationView(folders, 'en', 'Research/Plans', null);
  assert.deepEqual(view.index.children(null).map(folder => folder.id), ['a']);
  assert.deepEqual(view.index.children('a').map(folder => folder.id), ['b']);
  assert.deepEqual([...view.expanded], ['b', 'a']);
});
test('browse starts at the current folder path and does not invent an unfiled destination', () => {
  const view = destinationView(folders, 'en', '', 'b');
  assert.deepEqual([...view.expanded], ['b', 'a']);
  assert.equal(view.paths.get('b'), 'Research / Plans');
  assert.equal(view.index.children(null).length, 2);
  assert.equal(view.paths.has(null), false);
});
test('a missing path has no destinations and leaves the input folders unchanged', () => {
  assert.equal(destinationView(folders, 'en', 'unknown', null).index.children(null).length, 0);
  assert.equal(folders.length, 3);
});
