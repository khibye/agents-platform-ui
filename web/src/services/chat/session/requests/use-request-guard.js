import { useRef } from 'react';

export function useRequestGuard(cache, refresh, report, setError) {
  const inflight = useRef(new Set());
  async function guarded(key, action, scope, onError = report) {
    if (inflight.current.has(key)) return false;
    inflight.current.add(key);
    setError('');
    try {
      await action();
      return true;
    } catch (e) {
      onError(e, scope);
      cache.invalidate(key);
      cache.tag = undefined;
      void refresh().catch(report);
      return false;
    } finally {
      inflight.current.delete(key);
    }
  }
  return guarded;
}
