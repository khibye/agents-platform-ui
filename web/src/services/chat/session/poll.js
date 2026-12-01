import { useEffect } from 'react';
export function useServiceRefresh(refresh, report, reconcile) {
  useEffect(() => {
    const abort = new AbortController();
    let pending = false,
      settingsAt = 0;
    async function load() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const settingsDue = Date.now() - settingsAt >= 60_000;
        await refresh(abort.signal, settingsDue);
        if (settingsDue) settingsAt = Date.now();
      } catch (error) {
        report(error);
      } finally {
        pending = false;
      }
    }
    function resume() {
      if (document.hidden) return;
      settingsAt = 0;
      reconcile();
      void load();
    }
    void load();
    const timer = setInterval(load, 15_000);
    window.addEventListener('online', resume);
    window.addEventListener('focus', load);
    document.addEventListener('visibilitychange', resume);
    return () => {
      abort.abort();
      clearInterval(timer);
      window.removeEventListener('online', resume);
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [refresh, report, reconcile]);
}
