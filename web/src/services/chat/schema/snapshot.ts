import { record, list, string, integer, timestamp } from '../../transport/parse/validation.ts';
import { reviewHistory, reviewOutcome } from './approval/receipt.ts';
import { parseInterrupt } from './interrupt.ts';
import { parseResult } from './result.ts';

const knownStates = new Set(['idle', 'running', 'approval', 'stopped', 'completed', 'failed']);
function runState(value: unknown) {
  const state = string(value);
  if (!knownStates.has(state)) throw new Error('Unsupported run state.');
  return state;
}
function message(value: unknown) {
  const data = record(value),
    id = string(data.id),
    content = string(data.content ?? '');
  if (data.role === 'user') return { key: id, user: content };
  if (data.role !== 'assistant') throw new Error('Invalid message role.');
  const result = data.result == null ? null : parseResult(data.result);
  return {
    key: id,
    format: result ? 'sections' : 'text',
    answer: result?.sections.map((s) => s.content).join('\n') || content,
    result,
    progress: list(data.progress ?? []).map(string),
    receipts: reviewHistory(data.receipts),
    decision: data.decision == null ? null : reviewOutcome(data.decision),
  };
}
function queueItem(value: unknown) {
  const item = record(value);
  return { id: string(item.id), text: string(item.text), editing: item.editing === true };
}
export function snapshot(value: unknown) {
  const data = record(value);
  const run = data.run == null ? null : record(data.run);
  return {
    id: string(data.id),
    title: string(data.title),
    agentId: string(data.agent_id),
    folderId: data.folder_id == null ? null : string(data.folder_id),
    archived: data.archived === true,
    bookmarks: list(data.bookmarks ?? []).map(string),
    lastMessageAt: timestamp(data.last_message_at),
    metadataRevision: integer(data.metadataRevision ?? 0),
    turns: list(data.messages).map(message),
    queue: list(data.queue).map(queueItem),
    queuePaused: data.queue_paused === true,
    queueRevision: integer(data.queue_revision),
    state: runState(run?.status ?? 'idle'),
    runVersion: run?.version == null ? null : integer(run.version),
    runId: run ? string(run.id) : null,
    progress: list(run?.progress ?? []).map(string),
    receipts: reviewHistory(run?.receipts),
    stopRequested: run?.stop_requested === true,
    partial: string(run?.partial ?? ''),
    interrupt: parseInterrupt(run?.interrupt),
    error: run?.error ? string(run.error) : null,
    cursor: integer(data.cursor),
    decision: null,
    loaded: true,
    revision: integer(data.revision ?? 0),
    needsRevision: 0,
    needsSnapshot: false,
  };
}
export function draft(agentId: string) {
  return snapshot({
    id: 'draft',
    title: '',
    agent_id: agentId,
    last_message_at: 0,
    messages: [],
    queue: [],
    queue_revision: 0,
    cursor: 0,
  });
}
export type Conversation = ReturnType<typeof snapshot>;
