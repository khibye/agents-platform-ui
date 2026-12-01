import { useEffect, useMemo, useRef, useState } from 'react';
import { FolderIndex } from '../model/folder-index';

export function useFolderTree(folders, chats, selected, locale) {
  const sidebar = useRef(null);
  const index = useMemo(
    () => new FolderIndex(folders, chats, locale),
    [folders, chats, locale],
  );
  const folderId = chats.find((chat) => chat.id === selected)?.folderId;
  const path = JSON.stringify(index.ancestors(folderId));
  const [expanded, setExpanded] = useState(() => new Set(JSON.parse(path)));
  const [editor, edit] = useState(null);
  useEffect(() => {
    const ancestors = JSON.parse(path);
    if (ancestors.length)
      setExpanded((previous) => new Set([...previous, ...ancestors]));
  }, [path, selected]);

  function toggle(id) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function create(parentId) {
    if (parentId)
      setExpanded(
        (previous) => new Set([...previous, ...index.ancestors(parentId)]),
      );
    edit({ kind: 'create', id: parentId });
  }
  function close() {
    edit(null);
    requestAnimationFrame(() => {
      const row =
        editor?.id &&
        sidebar.current?.querySelector(
          `.folderToggle[data-folder-id="${CSS.escape(editor.id)}"]`,
        );
      (row || sidebar.current?.querySelector('.newFolderTrigger'))?.focus({
        preventScroll: true,
      });
    });
  }
  return { sidebar, expanded, toggle, index, editor, edit, create, close };
}
