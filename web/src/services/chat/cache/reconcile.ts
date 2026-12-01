import type { Conversation } from '../schema/snapshot.ts';
import { mergeIndex } from './index.ts';

/** Reconcile an older index with individual thread updates observed while it was in flight. */
export function overlappingIndex(
  before: Conversation[],
  current: Conversation[],
  incoming: Conversation[],
) {
  const baseline = new Map(before.map((row) => [row.id, row]));
  const currentIds = new Set(current.map((row) => row.id));
  const present = incoming.filter((row) => currentIds.has(row.id) || !baseline.has(row.id));
  const advertised = new Set(present.map((row) => row.id));
  const modified = current.filter((row) => !advertised.has(row.id) && baseline.get(row.id) !== row);
  return [...modified, ...mergeIndex(current, present)];
}
