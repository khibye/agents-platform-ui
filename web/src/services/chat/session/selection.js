import { useEffect, useRef } from 'react';
export function useSelection(selected, dependencies) {
  const { api, cache, streams, recovery, report } = dependencies;
  const missing =
    selected &&
    (!selected.loaded || selected.needsSnapshot || selected.needsRevision > selected.revision);
  const watching = !missing && streams.watching(selected?.id, selected?.runId);
  const latest = useRef(selected);
  latest.current = selected;
  useEffect(() => {
    const selected = latest.current;
    if (!selected || recovery.pending(selected.id)) return;
    if (!missing) {
      if (!watching && selected.state === 'running') void streams.watch(selected);
      return;
    }
    streams.detach(selected.id);
    const abort = new AbortController();
    api
      .get(selected.id, abort.signal)
      .then((chat) => {
        if (cache.acceptExisting(chat)) recovery.reset(chat.id);
        else if (cache.read().some((row) => row.id === chat.id)) recovery.schedule(chat.id);
      })
      .catch((error) => {
        if (!abort.signal.aborted) {
          report(error);
          if (error?.status === 404 || error?.status === 410) cache.remove(selected.id);
          else recovery.schedule(selected.id);
        }
      });
    return () => abort.abort();
  }, [
    selected?.id,
    selected?.state,
    selected?.runId,
    selected?.needsRevision,
    missing,
    watching,
    recovery.tick,
    api,
    cache,
    streams,
    report,
  ]);
}
