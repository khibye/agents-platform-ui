interface Turn {
  key?: string;
  user?: string;
  answer?: string;
  result?: { unresolved?: Array<{ point: string }> } | null;
  gap?: boolean;
  position?: number | null;
}

export interface IndexedTurn {
  key: string;
  prompt: string;
  reply: string;
}

export interface ReaderChat {
  id: string;
  turns: Turn[];
  bookmarks: string[];
  messageIndex?: IndexedTurn[] | null;
  messageWindows?: Array<{first: number; last: number}>;
}

export function turnIndex(turns: Turn[], unresolved: string): IndexedTurn[] {
  return turns.flatMap((turn, index) => {
    if (!turn.user) return [];
    const reply = turns[index + 1];
    return [
      {
        key: turn.key ?? String(index),
        prompt: turn.user,
        reply:
          reply?.answer || (reply?.result?.unresolved?.length || reply?.gap ? unresolved : ''),
      },
    ];
  });
}

export function readerIndex(chat: ReaderChat, unresolved: string): IndexedTurn[] {
  const boundaries = new Set(chat.messageWindows?.slice(0, -1).map(window => window.last));
  const positions = new Map(chat.turns.map(turn => [turn.key, turn.position]));
  const loaded = turnIndex(chat.turns, unresolved).map(turn =>
    boundaries.has(positions.get(turn.key) ?? -1) ? { ...turn, reply: '' } : turn);
  if (!chat.messageIndex) return loaded;
  const byKey = new Map(loaded.map(turn => [turn.key, turn]));
  return chat.messageIndex.map(turn => byKey.get(turn.key) ?? turn);
}
