import { useEffect, useState } from 'react';

const compactViewport = '(max-width: 820px)';

/** A desktop sidebar preference is independent of the transient compact drawer. */
export function useHistoryPanel() {
  const [compact, setCompact] = useState(() => matchMedia(compactViewport).matches);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const media = matchMedia(compactViewport);
    const sync = () => {
      setCompact(media.matches);
      setDrawerOpen(false);
    };
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  return {
    compact,
    visible: compact ? drawerOpen : desktopOpen,
    toggle: compact ? setDrawerOpen : setDesktopOpen,
  };
}
