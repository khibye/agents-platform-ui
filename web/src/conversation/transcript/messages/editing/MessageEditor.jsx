import { useLocale } from "../../../../i18n";
import { MessageEditActions } from "./actions/MessageEditActions";
import { useEditorExit } from "./actions/use-editor-exit";
import { MessageEditField } from "./field/MessageEditField";

export function MessageEditor({ edit, available, hasQueued }) {
  const { t } = useLocale();
  const { editor, input, save, cancel, finishCancel } = edit;
  const form = useEditorExit(editor.closing, finishCancel);
  const error = editor.error || (!available ? "unavailable" : null);
  const explanation = t("chat:messageEdit.explanation");
  const detail = hasQueued
    ? `${explanation} ${t("chat:messageEdit.queueNote")}`
    : explanation;
  return (
    <form
      ref={form}
      className="messageEditor"
      onSubmit={save}
      aria-busy={editor.busy}
      inert={editor.closing || undefined}
      data-closing={editor.closing || undefined}
    >
      <MessageEditField
        editor={editor}
        input={input}
        cancel={cancel}
        label={t("chat:messageEdit.field")}
      />
      <MessageEditActions
        editor={editor}
        available={available}
        detail={detail}
        t={t}
      />
      {error && (
        <div className="messageEditDetails">
          <div className="messageEditDetailsClip">
            <p role="alert">{t(`chat:messageEdit.${error}`)}</p>
          </div>
        </div>
      )}
    </form>
  );
}
