interface Turn {
  key?: string;
  user?: string;
  answer?: string;
  result?: { unresolved?: Array<{ point: string }> } | null;
  gap?: boolean;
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
