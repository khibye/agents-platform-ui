import { useLayoutEffect, useRef, useState } from 'react';
import { focusSelectedDestination } from './focus-selected';

export function useRailDisclosure() {
  const [open, setOpen] = useState(false);
  const launcher = useRef(null);
  const panel = useRef(null);
  useLayoutEffect(() => {
    if (!open) return;
    const events = new AbortController();
    const options = { signal: events.signal };
    const close = () => setOpen(false);
    const outside = ({ target }) => {
      if (!panel.current?.contains(target) && !launcher.current?.contains(target)) close();
    };
    focusSelectedDestination(panel.current);
    document.addEventListener('pointerdown', outside, options);
    document.addEventListener('focusin', outside, options);
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return;
        close();
        launcher.current?.focus({ preventScroll: true });
      },
      options,
    );
    window.addEventListener('popstate', close, options);
    matchMedia('(max-width: 820px)').addEventListener('change', close, options);
    return () => events.abort();
  }, [open]);
  function close() {
    if (open) launcher.current?.focus({ preventScroll: true });
    setOpen(false);
  }
  return { launcher, panel, open, close, toggle: () => setOpen((value) => !value) };
}
