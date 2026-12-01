import { useLayoutEffect, useRef, useState } from 'react';

/** Keep keyboard ownership across the local editor and its revised action. */
export function useReviewEditor(revision) {
  const region = useRef(null);
  const restore = useRef(false);
  const [editingRevision, setEditingRevision] = useState(null);
  const editing = editingRevision === revision;
  useLayoutEffect(() => {
    if (editing || !restore.current) return;
    restore.current = false;
    const current = document.activeElement;
    if (document.hidden || (current !== document.body && !region.current?.contains(current)))
      return;
    const target =
      region.current?.querySelector('[data-review-edit]:enabled') ??
      region.current?.querySelector('button:enabled');
    target?.focus({ preventScroll: true });
  }, [editing, revision]);
  function cancel() {
    restore.current = true;
    setEditingRevision(null);
  }
  async function save(action) {
    restore.current = true;
    if (!(await action())) restore.current = false;
  }
  return { region, editing, begin: () => setEditingRevision(revision), cancel, save };
}
