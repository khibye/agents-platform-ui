import { useLayoutEffect, useState, type RefObject } from 'react';

// Keep the last visible content while its inert surface transitions out.
// Reopening cancels disposal, including when the transition reverses mid-frame.
export function useExitValue<T>(value: T | null, element: RefObject<HTMLElement | null>) {
  const [last, setLast] = useState(value);
  if (value !== null && last !== value) setLast(value);

  useLayoutEffect(() => {
    if (value !== null || last === null) return;
    const motion = element.current?.getAnimations() ?? [];
    if (!motion.length) {
      setLast(null);
      return;
    }
    let cancelled = false;
    Promise.allSettled(motion.map((animation) => animation.finished)).then(() => {
      if (!cancelled) setLast(null);
    });
    return () => {
      cancelled = true;
    };
  }, [value, last, element]);

  return value ?? last;
}
