import { useLayoutEffect, useRef, useState } from "react";
import { measureEditPosition } from "../../transcript/messages/editing/field/anchor";

export function useMessageEdit(
  { chat, session, lang },
  writer,
  { onBegin, onSaved },
) {
  const [draftEditor, setEditor] = useState(null);
  const showsAcceptedRevision = draftEditor?.acceptedAgainst != null &&
    draftEditor.acceptedAgainst !== chat.revision;
  const editor = showsAcceptedRevision ? null : draftEditor;
  const pending = useRef(false);
  const editedRow = useRef(null);
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (showsAcceptedRevision) setEditor(null);
  }, [showsAcceptedRevision]);
  useLayoutEffect(() => {
    if (editor || !restoreFocus.current) return;
    restoreFocus.current = false;
    const target = editedRow.current?.querySelector(".messageEditButton") ??
      writer.current;
    target?.focus({ preventScroll: true });
  }, [editor, writer]);
  function begin(message, event) {
    if (editor || !message.canEdit) return;
    onBegin();
    const opener = event.currentTarget;
    editedRow.current = opener.closest("[data-turn-anchor]");
    setEditor({
      original: message,
      text: message.user,
      base: chat,
      position: measureEditPosition(
        editedRow.current,
        opener,
      ),
      error: null,
      busy: false,
    });
  }
  function cancel() {
    if (pending.current || editor?.closing) return;
    setEditor((previous) => previous && { ...previous, closing: true });
  }
  function finishCancel() {
    const row = editedRow.current;
    const focused = row?.ownerDocument.activeElement;
    restoreFocus.current = focused === row?.ownerDocument.body || row?.contains(focused);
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
      // Keep the outgoing editor in place until the acknowledged revision is visible.
      setEditor((previous) => ({ ...previous, acceptedAgainst: chat.revision }));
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
