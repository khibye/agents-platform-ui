import { integer, list, record, string } from '../../../transport/parse/validation.ts';

export function reviewOutcome(value: unknown) {
  if (value === 'approved' || value === 'rejected') return value;
  throw new Error('Unsupported review receipt.');
}

export function reviewReceipt(value: unknown) {
  const row = record(value);
  return { tool: string(row.tool), outcome: reviewOutcome(row.outcome) };
}

export function reviewHistory(value: unknown) {
  return list(value ?? []).map((entry) => ({
    ...reviewReceipt(entry),
    at: integer(record(entry).at),
  }));
}

export type Receipt = ReturnType<typeof reviewHistory>[number];
