import { useRef } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { openSearchPanel } from "@codemirror/search";
import { JsonToolbar } from "./toolbar";
import { useJsonExtensions } from "./attributes/use-extensions";

function formatDocument(view) {
  if (!view) return;
  const formatted = JSON.stringify(JSON.parse(view.state.doc.toString()), null, 2);
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: formatted },
    selection: { anchor: 0 },
  });
  view.scrollDOM.scrollTop = 0;
  view.scrollDOM.scrollLeft = 0;
}

export default function JsonEditor({
  id,
  text,
  label,
  change,
  invalid = false,
  readOnly = false,
  errorId,
  autoFocus = false,
}) {
  const editor = useRef(null);
  const extensions = useJsonExtensions({ id, label, readOnly, invalid, errorId });

  return (
    <div className="approvalCode">
      <JsonToolbar
        label={label}
        invalid={invalid}
        readOnly={readOnly}
        format={() => formatDocument(editor.current?.view)}
        find={() =>
          editor.current?.view && openSearchPanel(editor.current.view)
        }
      />
      <CodeMirror
        onCreateEditor={(view) => { view.scrollDOM.tabIndex = 0; }}
        autoFocus={autoFocus}
        ref={editor}
        value={text}
        theme="none"
        editable={!readOnly}
        readOnly={readOnly}
        extensions={extensions}
        onChange={change}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: !readOnly,
        }}
      />
    </div>
  );
}
