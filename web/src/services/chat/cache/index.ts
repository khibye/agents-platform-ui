import { record, integer } from '../../transport/parse/validation.ts';
import { snapshot, type Conversation } from '../schema/snapshot.ts';

export function summary(value: unknown): Conversation {
  const data = record(value);
  return {
    ...snapshot({ ...data, messages: [], queue: [], cursor: 0 }),
    loaded: false,
    revision: integer(data.revision ?? 0),
  };
}
export function mergeIndex(current: Conversation[], incoming: Conversation[]): Conversation[] {
  const byId = new Map(current.map((chat) => [chat.id, chat]));
  return incoming.map((row) => {
    const old = byId.get(row.id);
    if (!old) return row;
    if (!old.loaded) return old.revision >= row.revision ? old : row;
    // A detail request may have completed after this index request started.
    if (Math.max(old.needsRevision, old.revision) >= row.revision) return old;
    return {
      ...old,
      title: row.title,
      folderId: row.folderId,
      archived: row.archived,
      bookmarks: row.bookmarks,
      queuePaused: row.queuePaused,
      metadataRevision: row.metadataRevision,
      lastMessageAt: row.lastMessageAt,
      lastUserMessageAt: row.lastUserMessageAt,
      estimatedUserMessageAt: row.estimatedUserMessageAt,
      state: row.state,
      runId: row.runId,
      needsRevision: row.revision,
    };
  });
}
