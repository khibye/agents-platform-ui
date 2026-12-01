import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export function usePreviewState(nav: RefObject<HTMLElement | null>, revision: number) {
  const [index, select] = useState<number | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelLeave = () => clearTimeout(timeout.current);
  const close = () => {
    cancelLeave();
    select(null);
  };
  const inspect = (next: number) => {
    cancelLeave();
    select(next);
  };
  function leave() {
    cancelLeave();
    timeout.current = setTimeout(() => {
      if (!nav.current?.contains(document.activeElement)) select(null);
    }, 180);
  }

  useLayoutEffect(() => {
    clearTimeout(timeout.current);
    select(null);
  }, [revision]);
  const open = index !== null;
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) select(null);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open, nav]);
  useEffect(() => () => clearTimeout(timeout.current), []);
  return { index, inspect, close, leave, cancelLeave };
}
