import { useLayoutEffect, useRef, type RefObject } from 'react';
import { editorHeight } from './measure';
import { resizeEditor } from './transition';

export function useComposerSize(
  writer: RefObject<HTMLTextAreaElement | null>,
  feed: RefObject<HTMLElement | null>,
  text: string,
  context: string,
) {
  const initialized = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const editor = writer.current,
      pane = feed.current;
    if (!editor || !pane) return;
    let cancel: (() => void) | undefined;
    let lastWidth: number;
    const viewport = window.visualViewport;
    const resize = () => {
      cancel?.();
      const height = editorHeight(editor);
      if (initialized.current !== editor) {
        // Native rows are only a fallback; a new chat must paint its measured
        // height immediately instead of briefly shrinking an empty writer.
        initialized.current = editor;
        editor.style.height = `${height}px`;
        return;
      }
      cancel = resizeEditor(editor, pane, height);
    };
    const checkWidth = () => {
      if (editor.clientWidth !== lastWidth) {
        lastWidth = editor.clientWidth;
        resize();
      }
    };
    checkWidth();
    const observer = new ResizeObserver(checkWidth);
    observer.observe(editor);
    window.addEventListener('resize', resize);
    viewport?.addEventListener('resize', resize);
    return () => {
      cancel?.();
      observer.disconnect();
      window.removeEventListener('resize', resize);
      viewport?.removeEventListener('resize', resize);
    };
  }, [writer, feed, text, context]);
}
