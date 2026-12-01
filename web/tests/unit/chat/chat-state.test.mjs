import test from 'node:test';
import assert from 'node:assert/strict';
import { draft, snapshot } from '../../../src/services/chat/schema/snapshot.ts';
import { applyEvent, streamEvent } from '../../../src/services/chat/streams/event.ts';
import { mergeIndex, summary } from '../../../src/services/chat/cache/index.ts';
import { parseInterrupt } from '../../../src/services/chat/schema/interrupt.ts';

const metadata = {
  id: 'one',
  agent_id: 'agent',
  title: 'Chat',
  last_message_at: 123,
  metadataRevision: 1,
  queue_revision: 2,
  revision: 3,
};
const full = snapshot({
  ...metadata,
  messages: [{ id: 'm1', role: 'user', content: 'Hello' }],
  queue: [],
  cursor: 8,
  run: { id: 'run', status: 'running', progress: ['Starting'], partial: '', error: null },
});
function event(type, text, cursor = 9) {
  const delta = type === 'delta' ? { content: text } : { reasoning_content: text };
  return {
    x_tact: { thread_id: 'one', run_id: 'run', type, version: 1, cursor },
    choices: [{ delta }],
  };
}
test('progress and answer deltas use separate fields and cursor replay is idempotent', () => {
  const first = applyEvent(full, streamEvent(event('progress', 'Lookup')));
  assert.deepEqual(first.progress, ['Starting', 'Lookup']);
  assert.strictEqual(applyEvent(first, streamEvent(event('progress', 'Lookup'))), first);
  const second = applyEvent(first, streamEvent(event('delta', 'Out', 10)));
  assert.equal(second.partial, 'Out');
  assert.equal(full.partial, '');
  assert.strictEqual(
    applyEvent(full, { ...streamEvent(event('delta', 'Error')), run: 'stale' }),
    full,
  );
});
test('invalid version and untrusted payload types fail before state is applied', () => {
  const raw = event('delta', []);
  assert.throws(() => streamEvent(raw));
  raw.x_tact.version = 3;
  assert.throws(() => streamEvent(raw));
  assert.throws(() =>
    snapshot({ ...metadata, messages: [{ id: 2, content: 'invalid', role: 'user' }] }),
  );
});
test('history index hydrates lazily, tracks remote revisions, and drops removed threads', () => {
  assert.equal(draft('agent').id, 'draft');
  const row = summary(metadata),
    later = summary({ ...metadata, revision: 4, title: 'Renamed', metadataRevision: 2 });
  assert.equal(row.loaded, false);
  assert.equal(mergeIndex([], [row])[0], row);
  assert.equal(mergeIndex([full], [row])[0], full);
  const [merged] = mergeIndex([full], [later]);
  assert.equal(merged.needsRevision, 4);
  assert.equal(merged.turns[0].user, 'Hello');
  assert.equal(merged.title, 'Renamed');
  assert.deepEqual(mergeIndex([full], []), []);
});
test('interrupt preserves revision, action constraints and generic argument metadata', () => {
  const action = {
    name: 'adjust_order',
    args: { copies: 2 },
    description: 'Adjust order',
    display: {
      title: 'Adjust 2 copies',
      subtitle: 'Store 1',
      fields: [{ key: 'copies', kind: 'integer', label: 'Copies', min: 1, max: 5 }],
    },
  };
  const input = {
    id: 'proposal',
    revision: 5,
    action_requests: [action],
    review_configs: [{ action_name: 'adjust_order', allowed_decisions: ['edit', 'reject'] }],
  };
  const parsed = parseInterrupt(input);
  assert.equal(parsed.revision, 5);
  assert.deepEqual(parsed.actions[0].allowed, ['edit', 'reject']);
  assert.deepEqual(parsed.actions[0].fields[0], {
    ...action.display.fields[0], required: false, options: [],
  });
  assert.deepEqual(parsed.actions[0].details, [{ key: 'copies', label: 'Copies', value: 2 }]);
  assert.equal(parseInterrupt(null), null);
  assert.throws(() => parseInterrupt({ ...input, action_requests: [] }));
});
test('final snapshot replaces partial answer and retains decision, queue and ordered sections', () => {
  const result = { sections: [{ order: 1, content: 'Done', evidences: [] }], unresolved: [] };
  const done = snapshot({
    ...metadata,
    cursor: 15,
    messages: [{ id: 'a', role: 'assistant', content: 'Done', result, decision: 'approved' }],
    queue: [{ id: 'q', text: 'Next', editing: true }],
    run: { id: 'run', status: 'completed' },
  });
  assert.equal(done.turns[0].answer, 'Done');
  assert.equal(done.turns[0].decision, 'approved');
  assert.equal(done.queue[0].editing, true);
  assert.equal(done.state, 'completed');
  assert.equal(done.partial, '');
});

test('transport ambiguity preserves command identity while a successful command releases it', async () => {
  const { CommandIds } = await import('../../../src/services/chat/api/commands.ts');
  const keys = new CommandIds(),
    ids = [];
  await assert.rejects(
    keys.execute('control', { action: 'steer' }, async (id) => {
      ids.push(id);
      throw new TypeError('lost');
    }),
  );
  await keys.execute('control', { action: 'steer' }, async (id) => ids.push(id));
  await keys.execute('control', { action: 'steer' }, async (id) => ids.push(id));
  assert.equal(ids[0], ids[1]);
  assert.notEqual(ids[1], ids[2]);
});
test('hosted builds require configured secure service addresses', async () => {
  const { serviceAddress } = await import('../../../src/services/transport/address/endpoints.ts');
  assert.equal(serviceAddress(undefined, 8000, 'http://localhost:5173'), 'http://localhost:8000');
  assert.equal(
    serviceAddress('/core', 8000, 'https://app.example.org'),
    'https://app.example.org/core',
  );
  for (const value of [
    undefined,
    'http://another.example',
    'http://localhost:8000',
    'https://user@api.example',
    'javascript:unsafe',
  ])
    assert.throws(() => serviceAddress(value, 8000, 'https://app.example.org'));
});

test('the structured final arrives through SSE even before the history snapshot resolves', () => {
  const raw = event('final', '', 15);
  raw.x_tact.payload = {
    sections: [{ order: 0, content: 'Verified', evidences: [] }],
    unresolved: [],
  };
  const next = applyEvent(full, streamEvent(raw));
  assert.equal(next.state, 'completed');
  assert.deepEqual(next.turns.at(-1).result, raw.x_tact.payload);
  assert.strictEqual(applyEvent(next, streamEvent(raw)), next);
});

test('catalog routing restricts bearer tokens to configured agent origins', async () => {
  const { completionAddress } =
    await import('../../../src/services/transport/address/endpoints.ts');
  const core = 'https://agents.example',
    site = 'https://app.example';
  assert.equal(
    completionAddress(core + '/bookstore/chat', core, [], site),
    core + '/bookstore/chat',
  );
  assert.throws(() => completionAddress('https://other.example/chat', core, [], site));
  assert.equal(
    completionAddress('https://more.example/chat', core, ['https://more.example'], site),
    'https://more.example/chat',
  );
});

test('an unknown server run state or decision cannot enable misleading controls', () => {
  const base = { ...metadata, messages: [], queue: [], cursor: 0 };
  assert.throws(() =>
    snapshot({ ...base, run: { id: 'run', status: 'pending_external_approval' } }),
  );
  assert.throws(() =>
    snapshot({ ...base, messages: [{ id: 'a', role: 'assistant', decision: 'maybe' }] }),
  );
});

test('history rejects timestamps outside the date range before rendering a recent row', () => {
  assert.throws(
    () =>
      snapshot({
        ...metadata,
        messages: [],
        queue: [],
        cursor: 0,
        last_message_at: Number.MAX_SAFE_INTEGER,
      }),
    /timestamp/,
  );
});

test('run version increases with streamed transitions and remains optional for older cores', () => {
  const state = snapshot({
    ...metadata,
    messages: [],
    queue: [],
    cursor: 8,
    run: { id: 'run', status: 'running', version: 3 },
  });
  assert.equal(state.runVersion, 3);
  const raw = event('progress', 'Reading');
  raw.x_tact.run_version = 5;
  const latest = applyEvent(state, streamEvent(raw));
  assert.equal(latest.runVersion, 5);
  assert.equal(applyEvent(latest, streamEvent(event('progress', 'More', 10))).runVersion, 5);
  assert.equal(full.runVersion, null);
});

test('remote steer does not pair an unseen transcript with a newly actionable run version', () => {
  const raw = event('steered', '');
  raw.x_tact.run_version = 8;
  const next = applyEvent({ ...full, runVersion: 7 }, streamEvent(raw));
  assert.equal(next.needsSnapshot, true);
  assert.equal(next.runVersion, 7);
});

test('queue pause follows the authoritative thread and survives index refresh', () => {
  assert.equal(full.queuePaused, false);
  const paused = summary({ ...metadata, queue_paused: true, revision: 4 });
  assert.equal(paused.queuePaused, true);
  assert.equal(mergeIndex([full], [paused])[0].queuePaused, true);
});
