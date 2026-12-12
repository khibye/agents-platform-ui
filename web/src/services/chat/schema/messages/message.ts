import { record, string, list, integer } from '../../../transport/parse/validation.ts';
import { reviewHistory, reviewOutcome } from '../approval/receipt.ts';
import { parseResult } from '../result.ts';

export function parseMessage(value: unknown) {
  const data = record(value);
  const key = string(data.id), content = string(data.content ?? '');
  const position = data.position == null ? null : integer(data.position);
  if (data.role === 'user') return { key, position, user: content, canEdit: data.can_edit === true };
  if (data.role !== 'assistant') throw new Error('Invalid message role.');
  const result = data.result == null ? null : parseResult(data.result);
  return { key, position, format: result ? 'sections' : 'text',
    answer: result?.sections.map(section => section.content).join('\n') || content, result,
    progress: list(data.progress ?? []).map(string), receipts: reviewHistory(data.receipts),
    decision: data.decision == null ? null : reviewOutcome(data.decision) };
}
