import { useRef } from 'react';
import { useHeading } from './use-heading';

export function EditableTitle({ title, editing, onSave, onCancel, label, as: Element = 'h1' }) {
  const node = useHeading(title, editing);
  const cancelled = useRef(false);
  function save(event) {
    if (!editing || cancelled.current) return;
    const name = event.currentTarget.textContent.trim();
    if (name) onSave(name);
    else onCancel();
  }
  function keyDown(event) {
    if (!editing || event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      cancelled.current = true;
      onCancel();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }
  return (
    <Element
      key={String(editing)}
      ref={node}
      dir="auto"
      className={editing ? 'editingTitle' : ''}
      contentEditable={editing ? 'plaintext-only' : undefined}
      suppressContentEditableWarning
      role={editing ? 'textbox' : undefined}
      aria-label={editing ? label : undefined}
      onFocus={() => {
        cancelled.current = false;
      }}
      onBlur={save}
      onKeyDown={keyDown}
    >
      {title}
    </Element>
  );
}
