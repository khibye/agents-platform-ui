import { Pencil, X } from "lucide-react";
import { useLocale } from "../../../../i18n";

export function MessageFooter({ canEdit, reserved, editor, onEdit, onCancel }) {
  const { t } = useLocale();
  if (!canEdit) return null;
  if (reserved)
    return <span className="userMessageFooter" aria-hidden="true" />;
  const Icon = editor ? X : Pencil;
  const label = t(editor ? "common:actions.cancel" : "chat:messageEdit.action");
  return (
    <div className="userMessageFooter">
      <button
        type="button"
        className={editor ? "messageCancelButton" : "messageEditButton"}
        aria-label={label}
        aria-disabled={editor?.busy || editor?.closing || undefined}
        data-hint={label}
        onClick={editor ? onCancel : onEdit}
      >
        <Icon aria-hidden="true" />
      </button>
    </div>
  );
}
