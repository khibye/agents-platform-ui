import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationSettings } from './settings';

export function useNotificationSettings(scope) {
  const [state, setState] = useState(() => notificationSettings(scope));
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const refresh = useCallback(() => setState(notificationSettings(scope)), [scope]);
  const report = useCallback(error => setState(current => ({ ...current, error })), []);

  useEffect(() => {
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [refresh]);

  async function enable() {
    if (pending.current || !state.supported) return;
    pending.current = true;
    setBusy(true);
    try {
      const permission = Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission;
      localStorage.setItem(`${scope}:enabled`, String(permission === 'granted'));
      refresh();
    } catch {
      report('enableFailed');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function disable() {
    try {
      localStorage.setItem(`${scope}:enabled`, 'false');
      refresh();
    } catch {
      report('storageUnavailable');
    }
  }

  return { ...state, busy, enable, disable, refresh, report };
}
