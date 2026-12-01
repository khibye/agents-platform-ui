import { useLayoutEffect, useRef, type RefObject } from 'react';
import { previewTop } from '../geometry';

export function usePreviewPosition(
  rail: RefObject<HTMLDivElement | null>,
  index: number,
  count: number,
) {
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const preview = card.current,
      list = rail.current;
    const nav = list?.parentElement,
      stage = nav?.parentElement;
    const marker = list?.children[index];
    if (!preview || !list || !nav || !stage || !marker) return;
    const place = () => {
      const selected = marker.getBoundingClientRect();
      const top = previewTop(
        stage.getBoundingClientRect(),
        selected.top + selected.height / 2,
        preview.offsetHeight,
      );
      preview.style.top = `${top - nav.getBoundingClientRect().top}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    for (const node of [stage, list, preview]) observer.observe(node);
    list.addEventListener('scroll', place, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', place);
    };
  }, [rail, index, count]);
  return card;
}
