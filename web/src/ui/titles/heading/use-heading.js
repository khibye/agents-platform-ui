import { useLayoutEffect, useRef } from 'react';
import { updateEdges, scrollHeading } from './scroll';

function moveCaretToEnd(element) {
  element.focus({ preventScroll: true });
  const cursor = document.createRange();
  cursor.selectNodeContents(element);
  cursor.collapse(false);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(cursor);
}

export function useHeading(title, editing) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    const measure = () => updateEdges(node, editing);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.addEventListener('scroll', measure, options);
    node.addEventListener('input', measure, options);
    document.fonts.addEventListener('loadingdone', measure, options);
    if (!editing) node.addEventListener('wheel', scrollHeading, { ...options, passive: false });
    if (editing) moveCaretToEnd(node);
    measure();
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [title, editing]);
  return ref;
}
