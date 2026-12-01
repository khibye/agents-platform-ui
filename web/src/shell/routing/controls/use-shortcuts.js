import { useEffect, useEffectEvent } from 'react';

export function useNavigationShortcuts(search, reset, dialogOpen) {
  const onReset = useEffectEvent(reset);
  const onKey = useEffectEvent((event) => {
    if (document.activeElement?.closest('[role="dialog"]')) return;
    if (dialogOpen || event.defaultPrevented || event.isComposing) return;
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    search();
  });

  useEffect(() => {
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onReset);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onReset);
    };
  }, []);
}
