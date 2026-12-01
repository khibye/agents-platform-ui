import type { Folder } from '../folders/domain/folder.ts';
import { overlappingIndex } from './reconcile.ts';
import { mergeIndex } from './index.ts';
import type { Conversation } from '../schema/snapshot.ts';
import { applyEvent, type streamEvent } from '../streams/event.ts';

/** Holds the last accepted service snapshot and any newer, ordered stream deltas. */
export class ThreadCache {
  private rows: Conversation[] = [];
  private listeners = new Set<() => void>();
  folders: Folder[] = [];
  tag?: string;
  version = 0;
  read = () => this.rows;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(rows: Conversation[]) {
    this.rows = rows;
    this.version++;
    for (const listener of this.listeners) listener();
  }
  accept = (next: Conversation) => {
    const old = this.rows.find((c) => c.id === next.id);
    if (
      old &&
      (old.needsRevision > next.revision ||
        old.revision > next.revision ||
        (old.revision === next.revision && old.cursor > next.cursor))
    )
      return false;
    this.publish(old ? this.rows.map((c) => (c === old ? next : c)) : [next, ...this.rows]);
    return true;
  };
  acceptExisting = (next: Conversation) => {
    return this.rows.some((row) => row.id === next.id) && this.accept(next);
  };
  index(
    version: number,
    index: { items: Conversation[]; folders?: Folder[]; tag?: string } | null,
    before?: Conversation[],
  ) {
    if (!index) return;
    if (this.version !== version && !before) return;
    if (index.folders) this.folders = index.folders;
    if (this.version !== version) {
      if (before) this.publish(overlappingIndex(before, this.rows, index.items));
      return;
    }
    this.tag = index.tag;
    this.publish(mergeIndex(this.rows, index.items));
  }
  apply(event: ReturnType<typeof streamEvent>) {
    const row = this.rows.find((c) => c.id === event.thread);
    if (!row) return;
    const next = applyEvent(row, event);
    if (next !== row) this.publish(this.rows.map((c) => (c === row ? next : c)));
  }
  invalidate(id: string) {
    this.publish(this.rows.map((row) => (row.id === id ? { ...row, needsSnapshot: true } : row)));
  }
  remove(id: string) {
    this.publish(this.rows.filter((c) => c.id !== id));
  }
  notify() {
    this.publish([...this.rows]);
  }
}
