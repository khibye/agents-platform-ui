import { integer, list, record, string } from '../../../transport/parse/validation.ts';
import { parseMessage } from './message.ts';

const cursor = (value: unknown) => value == null ? null : string(value);
export function parseMessagePage(value: unknown) {
  if (value == null) return null;
  const data = record(value);
  return { generation: integer(data.generation), total: integer(data.total),
    startCursor: cursor(data.start_cursor), endCursor: cursor(data.end_cursor),
    nextBefore: cursor(data.next_before), nextAfter: cursor(data.next_after),
    hasBefore: data.has_before === true, hasAfter: data.has_after === true };
}
export function parseMessageIndex(value: unknown) {
  return value == null ? null : list(value).map(value => {
    const row = record(value);
    return { key: string(row.id), prompt: string(row.preview), reply: '', position: integer(row.position), canEdit: row.can_edit === true };
  });
}
export function parseHistoryPage(value: unknown) {
  const data = record(value);
  return { id: string(data.thread_id), revision: integer(data.revision),
    turns: list(data.messages).map(parseMessage), messagePage: parseMessagePage(data.page) };
}
export interface MessageWindow {
  first: number; last: number; start: string; end: string; hasBefore: boolean; hasAfter: boolean;
}
export function pageWindow(turns: {position?: number | null}[], page: ReturnType<typeof parseMessagePage>): MessageWindow[] {
  const positions = turns.flatMap(turn => turn.position == null ? [] : [turn.position]);
  if (!page?.startCursor || !page.endCursor || !positions.length) return [];
  return [{ first: Math.min(...positions), last: Math.max(...positions), start: page.startCursor,
    end: page.endCursor, hasBefore: page.hasBefore, hasAfter: page.hasAfter }];
}
