import { useCallback, useEffect, useRef } from 'react';

export function useFolderSync(refresh, report) {
  const channel = useRef(null);

  useEffect(() => {
    if (typeof BroadcastChannel !== 'function') return;
    const feed = new BroadcastChannel('tact:folder-changes');
    const lifetime = new AbortController();
    feed.onmessage = () => {
      void refresh(lifetime.signal, false).catch(report);
    };
    channel.current = feed;
    return () => {
      lifetime.abort();
      feed.close();
      channel.current = null;
    };
  }, [refresh, report]);

  return useCallback(async () => {
    channel.current?.postMessage('refresh');
    await refresh(undefined, false).catch(report);
  }, [refresh, report]);
}
