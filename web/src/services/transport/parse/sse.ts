import { withDeadline } from '../time/deadline.ts';
const MAX_EVENT_SIZE = 2 * 1024 * 1024;
export async function* readEvents(
  stream: ReadableStream<Uint8Array>,
  idleMilliseconds = 45_000,
): AsyncGenerator<unknown> {
  const reader = stream.getReader(),
    decoder = new TextDecoder();
  let buffer = '',
    fields: string[] = [],
    size = 0;
  try {
    while (true) {
      const chunk = await withDeadline(() => reader.read(), undefined, idleMilliseconds);
      if (chunk.done) throw new Error('The stream ended before completion.');
      buffer += decoder.decode(chunk.value, { stream: true });
      let end;
      while ((end = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, end).replace(/\r$/, '');
        buffer = buffer.slice(end + 1);
        if (line.startsWith('data:')) {
          fields.push(line.slice(5).replace(/^ /, ''));
          size += line.length;
          if (size > MAX_EVENT_SIZE) throw new Error('The stream event is too large.');
        }
        if (line === '' && fields.length) {
          const data = fields.join('\n');
          fields = [];
          size = 0;
          if (data === '[DONE]') return;
          yield JSON.parse(data);
        }
      }
      if (buffer.length > MAX_EVENT_SIZE) throw new Error('The stream event is too large.');
    }
  } finally {
    try {
      await reader.cancel();
    } finally {
      reader.releaseLock();
    }
  }
}
