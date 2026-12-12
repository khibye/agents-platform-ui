import test from 'node:test';
import assert from 'node:assert/strict';
import { ThreadCache } from '../../../src/services/chat/cache/thread-cache.ts';
import { draft } from '../../../src/services/chat/schema/snapshot.ts';
import { streamEvent } from '../../../src/services/chat/streams/event.ts';

const running = {
  ...draft('books'),
  id: 'one',
  title: 'Inventory question',
  state: 'running',
  runId: 'run-one',
  cursor: 5,
  revision: 3,
};
function event(type = 'final', overrides = {}) {
  return {
    ...streamEvent({
      x_tact: {
        version: 1,
        thread_id: running.id,
        run_id: running.runId,
        cursor: 6,
        type,
        payload:
          type === 'final'
            ? { sections: [{ order: 1, content: 'Available', evidences: [] }], unresolved: [] }
            : type === 'failed'
              ? { message: 'Unavailable' }
              : undefined,
      },
      choices: [{ delta: { content: 'Answer', reasoning_content: 'Looking up inventory' } }],
    }),
    ...overrides,
  };
}

test('an accepted live final announces its originating conversation once after publishing', () => {
  const cache = new ThreadCache();
  cache.accept(running);
  const notices = [];
  cache.subscribeCompletions((notice) => {
    assert.equal(cache.read()[0].state, 'completed');
    notices.push(notice);
  });
  cache.apply(event());
  cache.apply(event());
  cache.notify();
  assert.deepEqual(notices, [
    { threadId: 'one', runId: 'run-one', title: 'Inventory question', agentId: 'books' },
  ]);
});

test('saved history, index hydration and completed snapshot refreshes are silent', () => {
  const cache = new ThreadCache();
  const notices = [];
  cache.subscribeCompletions((notice) => notices.push(notice));
  const completed = { ...running, state: 'completed' };
  cache.accept(completed);
  cache.index(cache.version, { items: [completed] });
  cache.acceptExisting({ ...completed, revision: 4 });
  cache.notify();
  assert.deepEqual(notices, []);
});

test('stale, foreign and snapshot-blocked final events cannot announce completion', () => {
  const cache = new ThreadCache();
  cache.accept(running);
  const notices = [];
  cache.subscribeCompletions((notice) => notices.push(notice));
  cache.apply(event('final', { cursor: running.cursor }));
  cache.apply(event('final', { run: 'another-run' }));
  cache.apply(event('final', { thread: 'another-thread' }));
  cache.invalidate(running.id);
  cache.apply(event());
  assert.deepEqual(notices, []);
});

test('progress, partial answer, stopped and failed events are silent', () => {
  for (const type of ['progress', 'delta', 'stopped', 'failed']) {
    const cache = new ThreadCache();
    cache.accept(running);
    const notices = [];
    cache.subscribeCompletions((notice) => notices.push(notice));
    cache.apply(event(type));
    assert.deepEqual(notices, [], type);
  }
});

test('completion subscriptions detach independently and later runs retain their own identity', () => {
  const cache = new ThreadCache();
  cache.accept(running);
  const detached = [];
  const notices = [];
  const unsubscribe = cache.subscribeCompletions((notice) => detached.push(notice));
  cache.subscribeCompletions((notice) => notices.push(notice));
  unsubscribe();
  cache.apply(event());
  cache.accept({ ...running, runId: 'run-two', cursor: 7, revision: 4 });
  cache.apply(event('final', { run: 'run-two', cursor: 8 }));
  assert.deepEqual(detached, []);
  assert.deepEqual(notices.map((notice) => notice.runId), ['run-one', 'run-two']);
});
