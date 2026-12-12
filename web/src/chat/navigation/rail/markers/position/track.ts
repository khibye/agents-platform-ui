import type { RefObject } from 'react';
import { readingIndex } from '../../geometry.ts';
import type { IndexedTurn } from '../../turn-index';
import type { Destination } from './jump';

const scrollKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

export function trackPosition(
  pane: HTMLElement,
  target: RefObject<Destination | null>,
  setActive: (index: number) => void,
  items: IndexedTurn[],
) {
  const anchors = pane.querySelectorAll<HTMLElement>('[data-turn-anchor]');
  function sync() {
    const jump = target.current;
    if (jump) {
      // Preserve the chosen turn through loading, smooth travel and shared bottom offsets.
      if (jump.top === null) return;
      if (Math.abs(pane.scrollTop - jump.top) < 1) jump.arrived = true;
      else if (jump.arrived) target.current = null;
      if (target.current) return;
    }
    const limit = pane.scrollHeight - pane.clientHeight;
    const atBottom = limit > 1 && pane.scrollTop >= limit - 1;
    const index = atBottom
      ? Math.max(0, anchors.length - 1)
      : readingIndex(anchors, pane.getBoundingClientRect().top + 24);
    const key = anchors[index]?.getAttribute('data-turn-anchor');
    const global = items.findIndex((item) => item.key === key);
    setActive(global < 0 ? index : global);
  }
  function cancel() {
    if (!target.current) return;
    target.current = null;
    sync();
  }
  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  pane.addEventListener('scroll', sync, options);
  pane.addEventListener(
    'wheel',
    (event) => {
      if (event.deltaY) cancel();
    },
    options,
  );
  pane.addEventListener('pointerdown', cancel, options);
  pane.addEventListener(
    'keydown',
    (event) => {
      if (scrollKeys.includes(event.key)) cancel();
    },
    options,
  );
  pane.addEventListener(
    'scrollend',
    () => {
      const jump = target.current;
      // An earlier scrollend may arrive before the first frame of a replacement jump.
      if (!jump || jump.top === null || pane.scrollTop === jump.start) return;
      if (Math.abs(pane.scrollTop - jump.top) >= 1) cancel();
    },
    options,
  );
  const observer = new ResizeObserver(sync);
  observer.observe(pane);
  sync();
  return {
    cancel,
    dispose() {
      observer.disconnect();
      events.abort();
    },
  };
}
