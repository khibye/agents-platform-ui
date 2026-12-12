import test from 'node:test';
import assert from 'node:assert/strict';
import { allowedFolderParent, folderMoveTarget } from '../../../../src/conversation/folders/placement/policy.js';
const folders = [{ id: 'a', parentId: null }, { id: 'b', parentId: 'a' }, { id: 'c', parentId: 'b' }, { id: 'd', parentId: null }];
test('folder placement excludes self, descendants, stale ownership and cycles', () => {
  for (const id of ['a', 'b', 'c', 'foreign']) assert.equal(allowedFolderParent(folders, 'a', id), false);
  assert.equal(allowedFolderParent(folders, 'missing', 'd'), false);
  assert.equal(allowedFolderParent([{ id: 'a' }, { id: 'x', parentId: 'y' }, { id: 'y', parentId: 'x' }], 'a', 'x'), false);
});
test('moves can target another branch or top level and no-op parents stay disabled', () => {
  assert.equal(folderMoveTarget(folders, 'b', 'd')?.id, 'b');
  assert.equal(folderMoveTarget(folders, 'b', null)?.id, 'b');
  assert.equal(folderMoveTarget(folders, 'b', 'a'), null);
  assert.equal(folderMoveTarget(folders, 'a', null), null);
  assert.equal(allowedFolderParent(folders, 'b', 'a'), true);
});
