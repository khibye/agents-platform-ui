import { useCallback, useLayoutEffect, useState, type RefObject } from 'react';
import { scrollMetrics } from './metrics';

/** ResizeObserver covers a changing viewport; revision covers content growing inside it. */
export function useScrollRange(ref: RefObject<HTMLElement | null>, revision: unknown) {
  const [range, setRange] = useState({
    fraction: 1,
    position: 0,
    remaining: 0,
  });
  const measure = useCallback(() => {
    if (!ref.current) return;
    const next = scrollMetrics(ref.current);
    setRange((old) =>
      old.fraction === next.fraction &&
      old.position === next.position &&
      old.remaining === next.remaining
        ? old
        : next,
    );
  }, [ref]);
  useLayoutEffect(measure, [measure, revision]);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', measure);
    };
  }, [ref, measure]);
  return range;
}
