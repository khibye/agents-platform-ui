import { useEffect, useRef, useState } from 'react';
import { resolveDrop } from './operation/target';
import { trackFolderDrag } from './pointer';
import './styles/drag.css';

export function useFolderDrag(tree, session, chats) {
  const scroll = useRef(null),
    cancel = useRef(null),
    hoverTimer = useRef(null);
  const latest = useRef(null),
    pending = useRef(false),
    source = useRef(null);
  const [active, setActive] = useState(null),
    [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null),
    [moved, setMoved] = useState(null);
  latest.current = { tree, session, chats, folders: session.folders };
  useEffect(
    () => () => {
      cancel.current?.();
      clearTimeout(hoverTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (result !== 'saved') return;
    const timer = setTimeout(() => setResult(null), 5000);
    return () => clearTimeout(timer);
  }, [result]);
  useEffect(() => {
    if (!moved) return;
    const timer = setTimeout(() => setMoved(null), 220);
    return () => clearTimeout(timer);
  }, [moved]);
  function hover(id) {
    clearTimeout(hoverTimer.current);
    if (!id) return;
    hoverTimer.current = setTimeout(() => {
      const current = latest.current;
      if (current.folders.some((folder) => folder.id === id) && !current.tree.expanded.has(id))
        current.tree.reveal(id);
    }, 650);
  }
  async function finish(id) {
    clearTimeout(hoverTimer.current);
    setActive(null);
    cancel.current = null;
    const current = latest.current,
      selected = source.current;
    const entity =
      id === undefined || pending.current ? null : resolveDrop(current, selected, id || null);
    if (!entity) {
      current.tree.settleReveal();
      return;
    }
    current.tree.retainReveal(id || null);
    pending.current = true;
    setBusy(true);
    try {
      const saved = await (selected.kind === 'folder'
        ? current.session.moveFolder(entity, id || null)
        : current.session.moveChat(entity, id || null));
      setResult(saved ? 'saved' : 'failed');
      if (saved) setMoved(selected);
      latest.current.tree.settleReveal(saved ? id : null);
    } catch {
      latest.current.tree.settleReveal();
      setResult('failed');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function start(event, item, kind = 'chat') {
    if (!event.isPrimary || event.button !== 0 || pending.current || tree.editor) return;
    const valid =
      kind === 'folder'
        ? session.folders.some((folder) => folder.id === item.id)
        : chats.some((chat) => chat.id === item.id && !chat.archived && chat.id !== 'draft');
    if (!valid) return;
    cancel.current?.();
    const selected = { kind, id: item.id, revision: item.revision };
    source.current = selected;
    setResult(null);
    cancel.current = trackFolderDrag(event, {
      scroll,
      hover,
      finish,
      snapshot: () => latest.current,
      accepts: (id) => Boolean(resolveDrop(latest.current, selected, id || null)),
      activate: () => setActive(selected),
    });
  }
  const activeChat = active?.kind === 'chat' ? chats.find((chat) => chat.id === active.id) : null;
  const activeFolder =
    active?.kind === 'folder' ? session.folders.find((folder) => folder.id === active.id) : null;
  useEffect(() => {
    if (active?.kind === 'folder' && activeFolder?.revision !== active.revision) cancel.current?.();
  }, [active, activeFolder]);

  return {
    scroll,
    start,
    active: activeChat?.id,
    activeFolder: activeFolder?.id,
    dragging: Boolean(active),
    moved: moved?.kind === 'chat' ? moved.id : null,
    movedFolder: moved?.kind === 'folder' ? moved.id : null,
    moving: busy && source.current?.kind === 'chat' ? source.current.id : null,
    movingFolder: busy && source.current?.kind === 'folder' ? source.current.id : null,
    canUnfile: Boolean(activeChat?.folderId),
    title: activeChat?.title ?? activeFolder?.name,
    kind: source.current?.kind,
    busy,
    result,
    error: session.error,
  };
}
