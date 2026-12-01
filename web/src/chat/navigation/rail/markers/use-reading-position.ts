import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { trackPosition } from './position/track';

export function useReadingPosition(
  feed: RefObject<HTMLElement | null>,
  chatId: string,
  turnCount: number,
) {
  const [active, setActive] = useState(0);
  const jumpDestination = useRef<number | null>(null);

  useLayoutEffect(() => {
    jumpDestination.current = null;
  }, [chatId]);

  useLayoutEffect(() => {
    const pane = feed.current;
    if (!pane) return;
    return trackPosition(pane, jumpDestination, setActive);
  }, [feed, chatId, turnCount]);

  function jump(key: string, index: number) {
    const pane = feed.current;
    const anchor = pane?.querySelector<HTMLElement>(`[data-turn-anchor="${CSS.escape(key)}"]`);
    if (!pane || !anchor) return;
    const top =
      pane.scrollTop + anchor.getBoundingClientRect().top - pane.getBoundingClientRect().top - 20;
    pane.scrollTo({ top, behavior: 'instant' });
    jumpDestination.current = pane.scrollTop;
    setActive(index);
    pane.focus({ preventScroll: true });
  }
  return { active, jump };
}
