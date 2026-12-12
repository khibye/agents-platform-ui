import { useLayoutEffect, useRef } from "react";
import { useScrollRange } from "../../../../../chat/scroll/use-scroll-range";
import { messageEditKeyboard } from "../keyboard";
import { observeEditPosition } from "./anchor";
import { useFieldHeight } from "./sizing/use-field-height";
import { MessageFieldScroll } from "./scroll/MessageFieldScroll";
import "./field.css";

export function MessageEditField({ editor, input, cancel, label, hasError }) {
  const field = useRef(null);
  const text = editor.closing ? editor.original.user : editor.text;
  useFieldHeight(field, editor, hasError);
  const range = useScrollRange(field, text);
  useLayoutEffect(() => {
    const element = field.current;
    const end = element.value.length;
    element.focus({ preventScroll: true });
    element.setSelectionRange(end, end);
  }, []);
  useLayoutEffect(
    () => observeEditPosition(field.current, editor.position),
    [editor.position],
  );

  return (
    <div className="scrollRegion messageEditorLine">
      <div className="messageEditorField">
        <span className="userMessageText" aria-hidden="true">
          {text}
        </span>
        <textarea
          ref={field}
          rows={1}
          dir="auto"
          aria-label={label}
          value={text}
          readOnly={editor.busy}
          onChange={(event) => input(event.target.value)}
          onKeyDown={messageEditKeyboard(cancel, input)}
        />
      </div>
      <MessageFieldScroll field={field} {...range} />
    </div>
  );
}
