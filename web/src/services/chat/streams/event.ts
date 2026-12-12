import { integer, record, string, timestamp } from '../../transport/parse/validation.ts';
import { reviewReceipt } from '../schema/approval/receipt.ts';
import { parseResult } from '../schema/result.ts';
import { parseInterrupt } from '../schema/interrupt.ts';
import type { Conversation } from '../schema/snapshot';

export function streamEvent(value: unknown) {
  const event = record(value),
    ext = record(event.x_tact);
  if (ext.version !== 1) throw new Error('Unsupported stream protocol version.');
  const choices = event.choices;
  const delta = Array.isArray(choices) ? record(record(choices[0] ?? {}).delta ?? {}) : {};
  const type = string(ext.type);
  const text =
    type === 'delta'
      ? string(delta.content)
      : type === 'progress'
        ? string(delta.reasoning_content)
        : '';
  return {
    thread: string(ext.thread_id),
    run: string(ext.run_id),
    cursor: integer(ext.cursor),
    runVersion: ext.run_version == null ? null : integer(ext.run_version),
    sentAt: ext.sent_at == null ? null : timestamp(ext.sent_at),
    type,
    text,
    receipt: type === 'tool_decision' ? reviewReceipt(ext.payload) : null,
    result: type === 'final' ? parseResult(ext.payload) : null,
    error: type === 'failed' ? string(record(ext.payload).message) : null,
    interrupt: type === 'interrupt' ? parseInterrupt(ext.payload) : null,
  };
}
export function applyEvent(
  chat: Conversation,
  event: ReturnType<typeof streamEvent>,
): Conversation {
  if (event.thread !== chat.id || event.run !== chat.runId || event.cursor <= chat.cursor)
    return chat;
  if (chat.needsSnapshot) return chat;
  if (event.type === 'steered' || event.type === 'started') return { ...chat, needsSnapshot: true };
  const next = { ...chat, cursor: event.cursor, runVersion: event.runVersion ?? chat.runVersion };
  if (event.receipt) {
    const receipt = { ...event.receipt, at: chat.progress.length };
    return { ...next, receipts: [...chat.receipts, receipt] };
  }
  if (event.type === 'delta') return { ...next, partial: chat.partial + event.text };
  if (event.type === 'progress') return { ...next, progress: [...chat.progress, event.text] };
  if (event.interrupt) return { ...next, state: 'approval', interrupt: event.interrupt };
  if (event.type === 'stopped') return { ...next, state: 'stopped' };
  if (event.error) return { ...next, state: 'failed', error: event.error };
  if (event.result) {
    const turn = {
      key: event.run + '-final',
      position: null,
      sentAt: event.sentAt,
      format: 'sections',
      answer: event.result.sections.map((s) => s.content).join('\n'),
      result: event.result,
      progress: chat.progress,
      receipts: chat.receipts,
      decision: null,
    };
    return {
      ...next,
      state: 'completed',
      partial: '',
      interrupt: null,
      turns: [...next.turns, turn],
    };
  }
  return next;
}
