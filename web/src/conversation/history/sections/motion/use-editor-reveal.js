import { useEffect, useEffectEvent } from "react";

export function useEditorReveal(root, editor, collapsed, expand) {
  const reveal = useEffectEvent(() => expand(0));
  useEffect(() => {
    if (editor) reveal();
  }, [editor]);
  useEffect(() => {
    if (editor && !collapsed)
      root.current?.querySelector(".folderNameForm input")?.focus();
  }, [editor, collapsed, root]);
}
