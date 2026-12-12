import { useEffect, useState } from 'react';

export function useFolderAcknowledgement() {
  const [saved, confirmSaved] = useState(null);
  useEffect(() => {
    if (!saved) return;
    const timeout = setTimeout(() => confirmSaved(null), 1750);
    return () => clearTimeout(timeout);
  }, [saved]);
  return { saved, confirmSaved };
}
