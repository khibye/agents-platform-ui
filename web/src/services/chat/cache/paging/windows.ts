import type { MessageWindow } from '../../schema/messages/page.ts';

export function mergeWindows(existing: MessageWindow[], incoming: MessageWindow[], query: {before?: string; after?: string} = {}) {
  const sorted = [...existing, ...incoming].sort((a, b) => a.first - b.first);
  return sorted.reduce<MessageWindow[]>((windows, row) => {
    const previous = windows.at(-1);
    const adjacent = previous && (query.before === row.start || query.after === previous.end);
    if (!previous || (previous.last + 1 < row.first && !adjacent)) return [...windows, row];
    const first = previous.first <= row.first ? previous : row;
    const last = previous.last >= row.last ? previous : row;
    return [...windows.slice(0, -1), { ...first, last: last.last, end: last.end, hasAfter: last.hasAfter }];
  }, []);
}
