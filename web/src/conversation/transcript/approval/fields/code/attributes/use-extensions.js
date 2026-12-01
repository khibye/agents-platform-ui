import { useMemo } from 'react';
import { EditorView } from '@codemirror/view';
import { jsonExtensions } from '../syntax';

export function useJsonExtensions({ id, label, readOnly, invalid, errorId }) {
  return useMemo(
    () => [
      ...jsonExtensions,
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({
        ...(id ? { id } : {}),
        role: "textbox",
        dir: "ltr",
        "aria-label": label,
        "aria-multiline": "true",
        "aria-readonly": String(readOnly),
        "aria-invalid": String(invalid),
        ...(invalid && errorId ? { "aria-describedby": errorId } : {}),
      }),
    ],
    [id, label, readOnly, invalid, errorId],
  );
}
