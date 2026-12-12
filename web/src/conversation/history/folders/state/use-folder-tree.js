import { useEffect, useMemo, useRef, useState } from "react";
import { TitleSearch } from "../../../../ui/titles/search/title-search";
import { useBranchReveal } from "./reveal/use-reveal";
import { FolderIndex } from "../model/folder-index";
import { useFolderAcknowledgement } from "./use-folder-acknowledgement";

export function useFolderTree(folders, chats, selected, locale, query = "", historyTarget) {
  const sidebar = useRef(null);
  const acknowledgement = useFolderAcknowledgement();
  const index = useMemo(
    () => new FolderIndex(folders, chats, locale),
    [folders, chats, locale],
  );
  const search = useMemo(() => new TitleSearch(query, locale), [query, locale]);
  const filtered = useMemo(
    () => (search.active ? index.search(search) : null),
    [index, search],
  );
  const [searchBranches, setSearchBranches] = useState({
    query,
    collapsed: new Set(),
  });
  const folderId = chats.find((chat) => chat.id === selected)?.folderId;
  const revealFolder = historyTarget?.kind === "folder" ? historyTarget.id : folderId;
  const path = JSON.stringify(index.ancestors(revealFolder));
  const [expanded, setExpanded] = useState(() => new Set(JSON.parse(path)));
  const [editor, edit] = useState(null);
  const branchReveal = useBranchReveal(index, setExpanded, setSearchBranches);
  useEffect(() => {
    const ancestors = JSON.parse(path);
    if (ancestors.length)
      setExpanded((previous) => new Set([...previous, ...ancestors]));
  }, [path, selected, historyTarget]);

  function toggle(id) {
    if (filtered) {
      setSearchBranches((previous) => {
        const collapsed = new Set(
          previous.query === query ? previous.collapsed : [],
        );
        if (collapsed.has(id)) collapsed.delete(id);
        else collapsed.add(id);
        return { query, collapsed };
      });
      return;
    }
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
    edit({ kind: "create", id: parentId });
  }
  function close({ restoreFocus = true } = {}) {
    edit(null);
    if (!restoreFocus) return;
    requestAnimationFrame(() => {
      const row =
        editor?.id &&
        sidebar.current?.querySelector(
          `.folderToggle[data-folder-id="${CSS.escape(editor.id)}"]`,
        );
      (row || sidebar.current?.querySelector(".newFolderTrigger"))?.focus({
        preventScroll: true,
      });
    });
  }
  const visibleExpanded = filtered
    ? new Set(
        [...filtered.expanded].filter(
          (id) =>
            searchBranches.query !== query || !searchBranches.collapsed.has(id),
        ),
      )
    : expanded;
  return {
    sidebar,
    expanded: new Set([...visibleExpanded, ...branchReveal.revealed]),
    reveal: branchReveal.reveal,
    settleReveal: branchReveal.settleReveal,
    retainReveal: branchReveal.retainReveal,
    toggle,
    index: filtered?.index ?? index,
    firstChat: (id) => index.firstChat(id),
    searchActive: search.active,
    editor,
    edit,
    create,
    close,
    ...acknowledgement,
  };
}
