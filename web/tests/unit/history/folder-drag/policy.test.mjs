import test from 'node:test';
import assert from 'node:assert/strict';
import { dropChat, edgeVelocity } from '../../../../src/conversation/history/folders/drag/policy.js';
const chats = [{ id: 'saved', folderId: null }, { id: 'archived', archived: true }];
const folders = [{ id: 'parent' }, { id: 'child', parentId: 'parent' }];
test('allows saved conversations into current folders and subfolders', () => {
  assert.equal(dropChat(chats, folders, 'saved', 'child')?.id, 'saved');
  assert.equal(dropChat([{ id: 'saved', folderId: 'child' }], folders, 'saved', null)?.id, 'saved');
});
test('rejects drafts, archived, stale identities, unchanged and foreign destinations', () => {
  for (const [chat, folder] of [['draft', 'child'], ['missing', 'child'], ['archived', 'child'], ['saved', 'foreign'], ['saved', null]])
    assert.equal(dropChat(chats, folders, chat, folder), null);
});
test('scrolls only inside the history edge and stops outside its rectangle', () => {
  const rect = { top: 20, bottom: 300, left: 10, right: 200 };
  assert.equal(edgeVelocity({ x: 50, y: 160 }, rect), 0);
  assert.ok(edgeVelocity({ x: 50, y: 21 }, rect) < 0);
  assert.ok(edgeVelocity({ x: 50, y: 299 }, rect) > 0);
  assert.equal(edgeVelocity({ x: 220, y: 299 }, rect), 0);
});
