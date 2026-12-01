import { useLayoutEffect, useRef } from 'react';

const chooser = kind => kind === 'New' || kind === 'Agents';
const editor = () => document.querySelector('.writingDesk textarea');

function focusInitial(panel, kind) {
  const selector = chooser(kind) || kind === 'MoveChat' ? '#panel-heading' : kind === 'Delete' ? '[data-cancel]' : null;
  const target = selector && panel?.querySelector(selector);
  if (target) target.focus({ preventScroll: true });
  return Boolean(target);
}

export function usePanelFocus(kind) {
  const panel = useRef(null);
  const session = useRef(null);

  useLayoutEffect(() => {
    if (session.current && chooser(kind) && session.current.kind !== kind) {
      focusInitial(panel.current, kind);
      session.current = { ...session.current, kind };
    }
  }, [kind]);

  function openFocus(event) {
    session.current = { kind, opener: document.activeElement, editor: editor() };
    if (focusInitial(event.currentTarget, kind)) event.preventDefault();
  }

  function closeFocus(event) {
    const opened = session.current;
    session.current = null;
    const writer = editor();
    const opener = opened?.opener?.isConnected ? opened.opener : null;
    const cancelled = chooser(opened?.kind) && writer === opened.editor;
    const fallback = () => document.getElementById('workspace-content');
    const restoreOpener = cancelled || opened?.kind === 'MoveChat';
    const target = restoreOpener ? opener ?? writer ?? fallback() : writer ?? opener;
    if (target) {
      event.preventDefault();
      target.focus({ preventScroll: true });
    }
  }

  return { ref: panel, onOpenAutoFocus: openFocus, onCloseAutoFocus: closeFocus };
}
