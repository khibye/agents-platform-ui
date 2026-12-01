import assert from 'node:assert/strict';
import test from 'node:test';
import { historyIndex } from '../../../../src/services/chat/folders/domain/index.ts';
import { ThreadCache } from '../../../../src/services/chat/cache/thread-cache.ts';
import { IndexReader } from '../../../../src/services/chat/cache/refresh/reader.js';
import { snapshot } from '../../../../src/services/chat/schema/snapshot.ts';

const one = { id: '1', name: 'Shelf', parent_id: null, revision: 2 };
const chat = { id: 'chat', title: 'Book', agent_id: 'books', last_message_at: 0, metadataRevision: 1, queue_revision: 0, cursor: 0 };
const index = (folders, threads) => historyIndex({ folders, threads });

test('legacy threads and old summary servers start with an empty folder collection', () => {
  const result = historyIndex({ threads: [chat] });
  assert.deepEqual(result.folders, []);
  assert.equal(result.items[0].folderId, null);
});

test('folder moves update cached details and nested folder metadata together', () => {
  const incoming = index([one, { ...one, id: '2', name: 'Children', parent_id: '1' }], [
    { ...chat, folder_id: '2', revision: 4 },
  ]);
  const cache = new ThreadCache();
  cache.accept(snapshot({ ...chat, messages: [], queue: [] }));
  cache.index(cache.version, incoming);
  assert.equal(cache.read()[0].folderId, '2');
  assert.equal(cache.folders[1].parentId, '1');
  assert.throws(() => index([{ ...one, parent_id: 2 }], []));
  assert.throws(() => index([one], [{ ...chat, folder_id: false }]));
});

test('an older in-flight poll cannot undo a newer folder mutation refresh', async () => {
  const cache = new ThreadCache();
  const resolves = [];
  const api = { index: () => new Promise(resolve => resolves.push(resolve)) };
  const reader = new IndexReader(api, cache);
  const before = reader.load(), after = reader.load();
  resolves[1](index([one], [chat]));
  await after;
  resolves[0](index([], []));
  await before;
  assert.equal(cache.read().length, 1);
  assert.equal(cache.folders.length, 1);
});
