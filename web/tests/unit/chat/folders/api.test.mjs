import assert from 'node:assert/strict';
import test from 'node:test';
import { FolderApi } from '../../../../src/services/chat/folders/api.ts';
import { errorKey } from '../../../../src/services/transport/http/error-key.ts';

test('folder mutations address the resource and carry its observed revision', async () => {
  const calls = [];
  const api = new FolderApi({ json: (...args) => calls.push(args) });
  const folder = { id: 'folder/sales', name: 'Sales', parentId: null, revision: 3 };
  await api.create('New', null);
  await api.update(folder, { name: 'Renamed' });
  await api.update(folder, { parent_id: null });
  await api.remove(folder);
  assert.deepEqual(calls, [
    ['/v1/folders', 'POST', { name: 'New', parent_id: null }],
    ['/v1/folders/folder%2Fsales', 'PATCH', { revision: 3, name: 'Renamed' }],
    ['/v1/folders/folder%2Fsales', 'PATCH', { revision: 3, parent_id: null }],
    ['/v1/folders/folder%2Fsales?revision=3', 'DELETE'],
  ]);
});

test('a folder conflict reports how to recover without exposing raw server details', () => {
  assert.equal(errorKey({ status: 409 }, 'folders'), 'errors:service.folderConflict');
  assert.equal(errorKey({ status: 409 }), 'errors:service.conflict');
});

test('recursive deletion confirms the exact preview and returns removed IDs', async () => {
  const calls = [];
  const api = new FolderApi({
    json: async (...args) => {
      calls.push(args);
      return args[1] === 'DELETE'
        ? { deleted_chat_ids: ['chat'], deleted_folder_ids: ['a', 'child'] }
        : { scope: 'preview&scope', folders: 2, chats: 1 };
    },
  });
  const folder = { id: 'a', name: 'A', parentId: null, revision: 3 };
  const signal = new AbortController().signal;
  const preview = await api.deletePreview(folder, signal);
  assert.deepEqual(preview, { scope: 'preview&scope', folders: 2, chats: 1 });
  assert.deepEqual(await api.removeTree(folder, preview.scope), { chatIds: ['chat'], folderIds: ['a', 'child'] });
  assert.deepEqual(calls, [
    ['/v1/folders/a/delete-preview?revision=3', 'GET', undefined, signal],
    ['/v1/folders/a?revision=3&recursive=true&scope=preview%26scope', 'DELETE'],
  ]);
});
