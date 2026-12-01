import { useState, useRef, useEffect } from 'react';

/** Editing a queued item borrows the same writer while retaining its previous draft. */
export function useDraft(chat, queue, writer, report) {
  const [text, input] = useState(''),
    [editing, setEditing] = useState(null);
  const previous = useRef(''),
    finishing = useRef(false);
  useEffect(() => {
    if (!editing || finishing.current || chat.queue.some((i) => i.id === editing && i.editing))
      return;
    setEditing(null);
    input(previous.current);
    report('chat:queue.editConflict');
  }, [editing, chat.queue, report]);
  async function edit(item) {
    if (!item.editing && !(await queue({ action: 'edit', id: item.id }))) return;
    previous.current = text;
    input(item.text);
    setEditing(item.id);
    writer.current?.focus();
  }
  function restore() {
    setEditing(null);
    input(previous.current);
  }
  async function cancel(item = { id: editing }) {
    finishing.current = editing === item.id;
    if ((await queue({ action: 'cancel', id: item.id })) && editing === item.id) restore();
    finishing.current = false;
  }
  function sent(submitted) {
    input((current) => (current === submitted ? (editing ? previous.current : '') : current));
    setEditing(null);
  }
  return { text, input, editing, edit, cancel, finishing, sent };
}
