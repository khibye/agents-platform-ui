import test from 'node:test';
import assert from 'node:assert/strict';
import { withDeadline } from '../../../src/services/transport/time/deadline.ts';
import { readEvents } from '../../../src/services/transport/parse/sse.ts';

test('an unresponsive request releases its caller and aborts the network operation', async () => {
  let active;
  const pending = withDeadline(
    (signal) => {
      active = signal;
      return new Promise(() => {});
    },
    undefined,
    12,
  );
  await assert.rejects(pending, { name: 'TimeoutError' });
  assert.ok(active.aborted);
});

test('a streamed response can still be cancelled after its headers arrive', async () => {
  const parent = new AbortController();
  const signal = await withDeadline(async (signal) => signal, parent.signal, 12, true);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(signal.aborted, false);
  parent.abort();
  assert.equal(signal.aborted, true);
});

test('a silent stream is cancelled and triggers read-only recovery', async () => {
  let cancelled = false;
  const stream = new ReadableStream({
    cancel() {
      cancelled = true;
    },
  });
  await assert.rejects(readEvents(stream, 15).next(), { name: 'TimeoutError' });
  assert.ok(cancelled);
});
