import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDrop } from '../../../../src/conversation/history/folders/drag/operation/target.js';
import { parentChoices } from '../../../../src/conversation/folders/placement/policy.js';
import { destinationView } from '../../../../src/conversation/folders/picker/tree/destinations.js';

const folders = [
  { id: 'a', name: 'Alpha', parentId: null, revision: 3 },
  { id: 'b', name: 'Beta', parentId: 'a', revision: 1 },
  { id: 'c', name: 'Child', parentId: 'b', revision: 0 },
  { id: 'd', name: 'Delta', parentId: null, revision: 0 },
];

test('a folder drag cannot use a newer revision or a changed parent chain', () => {
  const source = { kind: 'folder', id: 'b', revision: 1 };
  assert.equal(resolveDrop({ folders }, source, 'd'), folders[1]);
  assert.equal(resolveDrop({ folders }, source, null), folders[1]);
  assert.equal(resolveDrop({ folders }, source, 'a'), null);
  assert.equal(resolveDrop({ folders }, { ...source, revision: 0 }, 'd'), null);
  const moved = folders.map((item) => (item.id === 'd' ? { ...item, parentId: 'c' } : item));
  assert.equal(resolveDrop({ folders: moved }, source, 'd'), null);
});

test('folder browsing retains the current parent for navigation but excludes the source subtree', () => {
  assert.deepEqual(parentChoices(folders, 'b'), [folders[0], folders[3]]);
  assert.deepEqual(parentChoices(folders, 'missing'), []);
});

test('filtering can hide the selected row without losing the full destination path', () => {
  const filtered = destinationView(folders, 'he', 'none', null);
  assert.deepEqual(filtered.index.children(null), []);
  assert.equal(filtered.paths.get('c'), 'Alpha / Beta / Child');
  const stale = destinationView(folders.slice(0, 2), 'en', '', null);
  assert.equal(stale.paths.has('c'), false);
});
