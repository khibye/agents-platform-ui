import test from 'node:test';
import assert from 'node:assert/strict';
import { FolderIndex } from '../../../../src/conversation/history/folders/model/folder-index.js';

const folders = [
  { id: 'y', name: 'Work', parentId: null },
  { id: 'z', name: 'Plans', parentId: 'y' },
  { id: 'a', name: 'Archive', parentId: null },
];
const chats = [
  { id: 'first', title: 'Weekly', folderId: 'z' },
  { id: 'second', title: 'Plan', folderId: 'z' },
  { id: 'third', title: 'Project' },
  { id: 'old', title: 'Project archive', archived: true },
];
test('organizes folders by name, retains activity order, and exposes the selected path', () => {
  const index = new FolderIndex(folders, chats, 'en');
  assert.deepEqual(index.children(null).map(x => x.id), ['a', 'y']);
  assert.deepEqual(index.conversations('z').map(x => x.id), ['first', 'second']);
  assert.deepEqual(index.conversations(null).map(x => x.id), ['third']);
  assert.deepEqual(index.ancestors('z'), ['z', 'y']);
});
test('shows chats whose folder is missing at the root while fetching updated folders', () => {
  assert.equal(new FolderIndex([], chats, 'en').conversations(null).length, 3);
});
