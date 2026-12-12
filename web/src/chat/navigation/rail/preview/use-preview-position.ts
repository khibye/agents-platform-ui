import { useLayoutEffect, type RefObject } from 'react';
import { previewTop } from '../geometry';

export function usePreviewPosition(
  card: RefObject<HTMLDivElement | null>,
  rail: RefObject<HTMLDivElement | null>,
  index: number,
  count: number,
) {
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
  }, [card, rail, index, count]);
}
