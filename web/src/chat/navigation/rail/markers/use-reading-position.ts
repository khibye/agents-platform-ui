import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { trackPosition } from './position/track';
import { jumpToTurn, type Destination } from './position/jump';
import type { IndexedTurn } from '../turn-index';

export function useReadingPosition(
  feed: RefObject<HTMLElement | null>,
  chatId: string,
  revision: number,
  items: IndexedTurn[],
) {
  const [active, setActive] = useState(0);
  const target = useRef<Destination | null>(null);
  const tracking = useRef<ReturnType<typeof trackPosition> | null>(null);

  useLayoutEffect(
    () => () => {
      target.current = null;
    },
    [chatId, revision],
  );

  useLayoutEffect(() => {
    const pane = feed.current;
    if (!pane) return;
    const tracker = trackPosition(pane, target, setActive, items);
    tracking.current = tracker;
    return () => {
      tracking.current = null;
      tracker.dispose();
    };
  }, [feed, chatId, revision, items]);

  function jump(index: number, ensure?: (key: string) => Promise<boolean>) {
    const pane = feed.current;
    if (!pane) return;
    setActive(index);
    void jumpToTurn(pane, items[index].key, target, () => tracking.current?.cancel(), ensure);
  }
  return { active, jump };
}
