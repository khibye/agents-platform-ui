import { ArrowUp } from "lucide-react";

export function MessageEditActions({ editor, available, detail, t }) {
  const text = editor.text.trim();
  const disabled =
    editor.busy || !available || !text || text === editor.original.user;
  const action = t(
    editor.busy ? "chat:messageEdit.saving" : "chat:messageEdit.save",
  );
  return (
    <div className="messageEditActions">
      <button
        type="submit"
        aria-label={action}
        aria-description={detail}
        aria-disabled={disabled}
        data-hint={detail}
        onClick={disabled ? (event) => event.preventDefault() : undefined}
      >
        <ArrowUp aria-hidden="true" />
      </button>
    </div>
  );
}
