import { useEffect, useState } from 'react';

const confirmationDuration = 5000;

/** Expire passive confirmations; keep errors and recovery actions available. */
export function useManagementNotice() {
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!notice || notice.error || notice.pending || notice.undoId) return;
    const timer = setTimeout(() => {
      setNotice((current) => current === notice ? null : current);
    }, confirmationDuration);
    return () => clearTimeout(timer);
  }, [notice]);

  return [notice, setNotice];
}
