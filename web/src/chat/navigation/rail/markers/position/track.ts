import type { RefObject } from 'react';
import { readingIndex } from '../../geometry';

export function trackPosition(
  pane: HTMLElement,
  jumpDestination: RefObject<number | null>,
  setActive: (index: number) => void,
) {
  const anchors = pane.querySelectorAll<HTMLElement>('[data-turn-anchor]');
  function sync() {
    // Several late turns can resolve to the same clamped scroll offset.
    if (jumpDestination.current !== null && Math.abs(pane.scrollTop - jumpDestination.current) < 1)
      return;
    jumpDestination.current = null;
    const limit = pane.scrollHeight - pane.clientHeight;
    const atBottom = limit > 1 && pane.scrollTop >= limit - 1;
    setActive(
      atBottom
        ? Math.max(0, anchors.length - 1)
        : readingIndex(anchors, pane.getBoundingClientRect().top + 24),
    );
  }
  sync();
  const observer = new ResizeObserver(sync);
  observer.observe(pane);
  pane.addEventListener('scroll', sync, { passive: true });
  return () => {
    observer.disconnect();
    pane.removeEventListener('scroll', sync);
  };
}
