import test from 'node:test';
import assert from 'node:assert/strict';
import { settledExpansion } from '../../../../src/conversation/history/folders/state/reveal/policy.js';
import { FolderIndex } from '../../../../src/conversation/history/folders/model/folder-index.js';
const folders = [{ id: 'a', name: 'A' }, { id: 'child', name: 'Child', parentId: 'a' }, { id: 'b', name: 'B' }];
const index = new FolderIndex(folders, [], 'en');
test('a cancelled or unrelated drop retains only the saved expansion', () => {
  const saved = new Set(['b']);
  assert.deepEqual([...settledExpansion(saved, index, null)], ['b']);
  assert.deepEqual([...saved], ['b']);
});
test('a confirmed destination preserves only its ancestor path and prior open branches', () => {
  assert.deepEqual([...settledExpansion(new Set(['b']), index, 'child')], ['b', 'child', 'a']);
});
test('empty folders have no expansion affordance while nested/chat content does', () => {
  assert.equal(index.hasContents('b'), false);
  assert.equal(index.hasContents('a'), true);
  assert.equal(new FolderIndex(folders, [{ id: 'c', folderId: 'b' }], 'en').hasContents('b'), true);
});
