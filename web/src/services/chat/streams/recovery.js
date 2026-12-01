import { useCallback, useEffect, useRef, useState } from 'react';

/** Each thread has one reconnect timer. A successful snapshot resets its backoff. */
export function useRecovery() {
  const attempts = useRef(new Map()),
    timers = useRef(new Map());
  const [tick, wake] = useState(0);
  useEffect(
    () => () => {
      for (const timer of timers.current.values()) clearTimeout(timer);
    },
    [],
  );
  const schedule = useCallback((id) => {
    if (timers.current.has(id)) return;
    const count = attempts.current.get(id) || 0;
    attempts.current.set(id, count + 1);
    timers.current.set(
      id,
      setTimeout(
        () => {
          timers.current.delete(id);
          wake((n) => n + 1);
        },
        Math.min(16_000, 700 * 2 ** Math.min(count, 5)),
      ),
    );
  }, []);
  const reset = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    attempts.current.delete(id);
  }, []);
  return { schedule, reset, pending: (id) => timers.current.has(id), tick };
}
