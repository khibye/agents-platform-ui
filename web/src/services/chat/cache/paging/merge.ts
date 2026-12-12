import type { Conversation } from '../../schema/snapshot.ts';
import { pageWindow, type parseHistoryPage } from '../../schema/messages/page.ts';
import { mergeWindows } from './windows.ts';

function authority(turns: Conversation['turns'], chat: Conversation) {
  if (!chat.messageIndex) return turns;
  const editable = new Map(chat.messageIndex.map(turn => [turn.key, turn.canEdit]));
  return turns.map(turn => turn.user !== undefined ? { ...turn, canEdit: editable.get(turn.key) === true } : turn);
}

function ordered<T extends {key: string; position?: number | null}>(turns: T[]) {
  return [...new Map(turns.map(turn => [turn.key, turn])).values()]
    .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity));
}
export function mergeSnapshot(old: Conversation | undefined, next: Conversation): Conversation {
  if (!old?.messagePage || !next.messagePage || old.messagePage.generation !== next.messagePage.generation) return next;
  const first = next.messageWindows[0]?.first ?? Infinity;
  const earlier = old.turns.filter(turn => turn.position != null && turn.position < first);
  return { ...next, turns: authority(ordered([...earlier, ...next.turns]), next),
    messageWindows: mergeWindows(old.messageWindows.filter(window => window.first < first), next.messageWindows) };
}
export function mergeHistoryPage(old: Conversation, incoming: ReturnType<typeof parseHistoryPage>, query: {before?: string; after?: string}): Conversation | null {
  if (!old.messagePage || !incoming.messagePage || old.messagePage.generation !== incoming.messagePage.generation) return null;
  const loaded = new Set(old.turns.map(turn => turn.key));
  const older = incoming.turns.filter(turn => !loaded.has(turn.key));
  return { ...old, turns: authority(ordered([...older, ...old.turns]), old),
    messageWindows: mergeWindows(old.messageWindows, pageWindow(incoming.turns, incoming.messagePage), query) };
}
