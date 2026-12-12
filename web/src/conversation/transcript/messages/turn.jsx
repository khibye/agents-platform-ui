import { MessageEditor } from "./editing/MessageEditor";
import "./editing/editing.css";
import { MessageFooter } from "./presentation/MessageFooter";
import "./presentation/editorial.css";

export function UserMessage({
  message,
  latest,
  edit,
  hasQueued,
  available = message.canEdit,
}) {
  const editor =
    edit?.editor?.original.key === message.key ? edit.editor : null;
  const position = editor?.position;
  return (
    <div
      data-turn-anchor={message.key}
      data-latest-user={latest || undefined}
      dir={position?.direction ?? "auto"}
      className="question userMessage"
      data-edit-anchor={
        position ? (position.room ? "bottom" : "top") : undefined
      }
      style={
        position
          ? {
              "--edit-trigger-offset": `${position.buttonOffset}px`,
              "--edit-message-width": `${position.width}px`,
              "--edit-original-text-height": `${position.textHeight}px`,
            }
          : undefined
      }
    >
      {editor ? (
        <MessageEditor
          edit={edit}
          available={available}
          hasQueued={hasQueued}
        />
      ) : (
        <span className="userMessageText">{message.user}</span>
      )}
      <MessageFooter
        canEdit={message.canEdit || Boolean(editor)}
        reserved={Boolean(edit?.editor && !editor)}
        editor={editor}
        onEdit={(event) => edit.begin(message, event)}
        onCancel={edit?.cancel}
      />
    </div>
  );
}
