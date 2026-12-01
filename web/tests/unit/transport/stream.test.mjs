import test from 'node:test';
import assert from 'node:assert/strict';
import { readEvents } from '../../../src/services/transport/parse/sse.ts';

test('POST stream handles split UTF-8, CRLF, comments and completion', async () => {
  const data = new TextEncoder().encode(
    ': keepalive\r\ndata: {"word":"שלום"}\r\n\r\ndata: [DONE]\n\n',
  );
  const stream = new ReadableStream({
    start(c) {
      for (const byte of data) c.enqueue(Uint8Array.of(byte));
      c.close();
    },
  });
  const events = [];
  for await (const item of readEvents(stream)) events.push(item);
  assert.deepEqual(events, [{ word: 'שלום' }]);
});
test('a truncated SSE response triggers recovery', async () => {
  const stream = new Response('data: {"word":').body;
  await assert.rejects(async () => {
    for await (const chunk of readEvents(stream)) void chunk;
  });
});
