interface Message {
  key: string;
  user?: string;
}

/** A completed or rehydrated assistant message occupies the same slot as its live reply. */
export function transcriptRows<T extends Message>(messages: readonly T[], pending: boolean) {
  type Row = { kind: 'user' | 'assistant'; key: string; message?: T };
  let prompt = 'opening';
  let part = 0;
  const replyKey = () => JSON.stringify(['assistant', prompt, part++]);
  const rows: Row[] = messages.map((message) => {
    if (message.user !== undefined) {
      prompt = message.key;
      part = 0;
      return { kind: 'user', key: JSON.stringify(['user', prompt]), message };
    }
    return { kind: 'assistant', key: replyKey(), message };
  });
  if (pending && rows.at(-1)?.kind !== 'assistant') {
    return [...rows, { kind: 'assistant', key: replyKey() } satisfies Row];
  }
  return rows;
}
