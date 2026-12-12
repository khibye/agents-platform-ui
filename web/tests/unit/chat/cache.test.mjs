import test from 'node:test';
import assert from 'node:assert/strict';
import { ThreadCache } from '../../../src/services/chat/cache/thread-cache.ts';
import { summary } from '../../../src/services/chat/cache/index.ts';
import { draft, snapshot } from '../../../src/services/chat/schema/snapshot.ts';

const current = { ...draft('books'), id: 'one', revision: 3, cursor: 5 };

test('History keeps the client message timestamp separate from later replies', () => {
  const wire = {
    id: current.id, title: 'Books', agent_id: 'books', last_message_at: 300,
    messages: [], queue: [], cursor: 0, queue_revision: 0, revision: 3,
  };
  assert.equal(snapshot(wire).lastUserMessageAt, null);
  assert.equal(snapshot(wire).estimatedUserMessageAt, null);
  const initial = snapshot({ ...wire, last_user_message_at: 100 });
  const cache = new ThreadCache();
  cache.accept(initial);
  const update = summary({ ...wire, last_message_at: 500, last_user_message_at: 400, revision: 4 });
  cache.index(cache.version, { items: [update] });
  assert.equal(cache.read()[0].lastUserMessageAt, 400);
  assert.equal(cache.read()[0].lastMessageAt, 500);
  const legacy = summary({ ...wire, estimated_user_message_at: 200, revision: 5 });
  cache.index(cache.version, { items: [legacy] });
  assert.equal(cache.read()[0].estimatedUserMessageAt, 200);
});

test('an older response cannot replace a newer local mutation or erase an active thread', () => {
  const cache = new ThreadCache();
  const initial = cache.version;
  cache.accept(current);
  cache.index(initial, { items: [], tag: 'stale' });
  cache.accept({ ...current, cursor: 3, title: 'stale' });
  cache.accept({ ...current, revision: 2, cursor: 15 });
  assert.equal(cache.read()[0], current);
  assert.equal(cache.tag, undefined);
  cache.index(cache.version, { items: [], tag: 'fresh' });
  assert.equal(cache.read().length, 0);
  assert.equal(cache.tag, 'fresh');
});

test('invalidating a single thread requests detail reconciliation and preserves other rows', () => {
  const cache = new ThreadCache();
  let updates = 0;
  const unsubscribe = cache.subscribe(() => updates++);
  cache.accept(current);
  const other = { ...current, id: 'two' };
  cache.accept(other);
  cache.invalidate('one');
  assert.equal(cache.read().find((row) => row.id === 'one').needsSnapshot, true);
  assert.equal(
    cache.read().find((row) => row.id === 'two'),
    other,
  );
  unsubscribe();
  cache.remove('one');
  assert.deepEqual(cache.read(), [other]);
  assert.equal(updates, 3);
});

test('returning online rehydrates live runs from their snapshot without replaying commands', async () => {
  const { RunConnections } = await import('../../../src/services/chat/streams/connections.js');
  const cache = new ThreadCache();
  const live = { ...current, state: 'running', runId: 'one-run' };
  cache.accept(live);
  cache.accept({ ...current, id: 'idle' });
  let tracked;
  const api = {
    watch: (_, signal) => {
      tracked = signal;
      return new Promise((_, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason)),
      );
    },
  };
  const streams = new RunConnections(api, cache, assert.fail);
  const reading = streams.watch(live);
  streams.reconcile();
  await reading;
  assert.equal(tracked.aborted, true);
  assert.equal(cache.read().find((c) => c.id === live.id).needsSnapshot, true);
  assert.equal(cache.read().find((c) => c.id === 'idle').needsRevision, 0);
});

test('retrying a prompt after an unknown result retains its request identity', async () => {
  const { RunConnections } = await import('../../../src/services/chat/streams/connections.js');
  const seen = [];
  const cache = new ThreadCache();
  const api = {
    async start(_thread, _agent, _text, _locale, requestId) {
      seen.push(requestId);
      if (seen.length === 1) throw new TypeError('Lost connection');
      return [];
    },
    async get() {
      return current;
    },
  };
  const streams = new RunConnections(api, cache, assert.fail);
  const send = () => streams.start(current.id, { id: 'books' }, 'Check inventory', 'en');
  await assert.rejects(send);
  await send();
  await send();
  assert.equal(seen[0], seen[1]);
  assert.notEqual(seen[2], seen[1]);
  streams.close();
});

test('a late detail response cannot regress a newer approval revision advertised by the index', () => {
  const cache = new ThreadCache();
  cache.accept(current);
  cache.index(cache.version, { items: [{ ...current, revision: 9, loaded: false }] });
  cache.accept({ ...current, revision: 4 });
  assert.equal(cache.read()[0].needsRevision, 9);
  cache.accept({ ...current, revision: 9 });
  assert.equal(cache.read()[0].needsRevision, 0);
});

test('in-flight reads for existing threads cannot resurrect a remote deletion', () => {
  const cache = new ThreadCache();
  cache.accept(current);
  cache.index(cache.version, { items: [] });
  cache.acceptExisting(current);
  assert.deepEqual(cache.read(), []);
});

test('confirmed folder deletion evicts only returned chat and folder IDs together', () => {
  const cache = new ThreadCache();
  const other = { ...current, id: 'unrelated' };
  const root = { id: 'root', name: 'Root', parentId: null, revision: 0 };
  const child = { id: 'child', name: 'Child', parentId: 'root', revision: 0 };
  const keep = { id: 'keep', name: 'Keep', parentId: null, revision: 0 };
  cache.index(cache.version, { items: [current, other], folders: [root, child, keep] });
  const original = cache.read(), version = cache.version;
  const updates = [];
  const unsubscribe = cache.subscribe(() => updates.push([cache.read(), cache.folders]));
  cache.removeFolderTree({ chatIds: [current.id], folderIds: [root.id, child.id] });
  unsubscribe();
  assert.deepEqual(updates, [[[other], [keep]]]);
  cache.index(version, { items: original }, original);
  assert.deepEqual(cache.read(), [other]);
});

test('a streaming update in one chat does not hide a remote approval in another', () => {
  const cache = new ThreadCache();
  cache.accept(current);
  const baseline = cache.read(),
    version = cache.version;
  cache.accept({ ...current, cursor: 6 });
  const remote = { ...current, id: 'other', state: 'approval', loaded: false };
  cache.index(version, { items: [current, remote] }, baseline);
  assert.equal(cache.read().find((row) => row.id === 'other')?.state, 'approval');
  assert.equal(cache.read().find((row) => row.id === current.id).cursor, 6);
});
