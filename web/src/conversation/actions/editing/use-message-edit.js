import { useRef, useState } from "react";
import { measureEditPosition } from "../../transcript/messages/editing/field/anchor";

export function useMessageEdit(
  { chat, session, lang },
  writer,
  { onBegin, onSaved },
) {
  const [editor, setEditor] = useState(null);
  const pending = useRef(false);
  const opener = useRef(null);
  function begin(message, event) {
    if (editor || !message.canEdit) return;
    onBegin();
    opener.current = event.currentTarget;
    setEditor({
      original: message,
      text: message.user,
      base: chat,
      position: measureEditPosition(
        opener.current.closest("[data-turn-anchor]"),
        opener.current,
      ),
      error: null,
      busy: false,
    });
  }
  function cancel() {
    if (pending.current || editor?.closing) return;
    setEditor((previous) => previous && { ...previous, closing: true });
    const target = opener.current?.isConnected
      ? opener.current
      : writer.current;
    target?.focus({ preventScroll: true });
  }
  function finishCancel() {
    setEditor((previous) => (previous?.closing ? null : previous));
  }
  async function save(event) {
    event.preventDefault();
    const text = editor?.text.trim();
    if (
      !text ||
      editor.closing ||
      pending.current ||
      text === editor.original.user
    )
      return;
    const current = chat.turns.find((turn) => turn.key === editor.original.key);
    if (!current?.canEdit) {
      setEditor((previous) => ({ ...previous, error: "unavailable" }));
      return;
    }
    pending.current = true;
    setEditor((previous) => ({ ...previous, busy: true, error: null }));
    const accepted = await session.guarded(
      chat.id,
      () =>
        session.editMessage(
          editor.base || chat,
          editor.original.key,
          text,
          lang,
        ),
      undefined,
      (error) =>
        setEditor((previous) => ({
          ...previous,
          base: null,
          error: error.status === 409 ? "conflict" : "failed",
        })),
    );
    pending.current = false;
    if (accepted) {
      onSaved();
      setEditor(null);
    } else {
      setEditor((previous) => ({ ...previous, busy: false }));
    }
  }
  function input(text) {
    setEditor((previous) => ({
      ...previous,
      text,
    }));
  }
  return {
    editor,
    begin,
    cancel,
    finishCancel,
    save,
    input,
  };
}
