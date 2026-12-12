import { useLayoutEffect, useRef } from 'react';

const chooser = kind => kind === 'New' || kind === 'Agents';
const editor = () => document.querySelector('.writingDesk textarea');

function focusInitial(panel, kind, stage) {
  const selector = stage === 'back' ? '.destinations button'
    : chooser(kind) || ['MoveChat', 'MoveFolder'].includes(kind) ? '#panel-heading'
    : ['Delete', 'DeleteFolder'].includes(kind) ? '[data-cancel]' : null;
  const target = selector && panel?.querySelector(selector);
  if (target) target.focus({ preventScroll: true });
  return Boolean(target);
}

function setOrigin(panel, opener) {
  if (!opener || opener === document.body) return;
  const source = opener.getBoundingClientRect();
  const sheet = panel.getBoundingClientRect();
  const position = (midpoint, start, size) => Math.min(100, Math.max(0, (midpoint - start) / size * 100));
  const x = position(source.left + source.width / 2, sheet.left, sheet.width);
  const y = position(source.top + source.height / 2, sheet.top, sheet.height);
  panel.style.setProperty('--dialog-origin', x + '% ' + y + '%');
}

export function usePanelFocus(kind, stage) {
  const panel = useRef(null);
  const session = useRef(null);

  useLayoutEffect(() => {
    if (session.current && chooser(kind) && session.current.kind !== kind) {
      focusInitial(panel.current, kind, stage);
      session.current = { ...session.current, kind };
    }
  }, [kind, stage]);

  function openFocus(event) {
    const opener = document.activeElement;
    session.current = { kind, opener, editor: editor() };
    setOrigin(event.currentTarget, opener);
    if (focusInitial(event.currentTarget, kind, stage)) event.preventDefault();
  }

  function closeFocus(event) {
    const opened = session.current;
    session.current = null;
    const writer = editor();
    const opener = opened?.opener?.isConnected ? opened.opener : null;
    const cancelled = chooser(opened?.kind) && writer === opened.editor;
    const fallback = document.getElementById('workspace-content');
    const folder = ['MoveFolder', 'DeleteFolder'].includes(opened?.kind);
    const restoreOpener = folder || cancelled || ['Delete', 'MoveChat'].includes(opened?.kind);
    const next = folder ? document.querySelector('.newFolderTrigger') : writer;
    const target = restoreOpener ? opener ?? next ?? fallback : writer ?? opener ?? fallback;
    if (target) {
      event.preventDefault();
      target.focus({ preventScroll: true });
    }
  }

  return { ref: panel, onOpenAutoFocus: openFocus, onCloseAutoFocus: closeFocus };
}
