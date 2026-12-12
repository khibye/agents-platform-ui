import { useLayoutEffect, useRef } from 'react';
import { useNavigationType } from 'react-router-dom';

const retainedEntries = 50;

export function usePageScroll(key, contentActive) {
  const type = useNavigationType();
  const positions = useRef(new Map());
  const previous = useRef(null);

  function remember() {
    if (!contentActive) return;
    const entries = positions.current;
    entries.delete(key);
    if (window.scrollY === 0) return;
    entries.set(key, window.scrollY);
    if (entries.size > retainedEntries) entries.delete(entries.keys().next().value);
  }

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  useLayoutEffect(() => {
    const returningFromPanel = previous.current?.key === key && !previous.current.contentActive;
    previous.current = { key, contentActive };
    const restore = contentActive && (type === 'POP' || returningFromPanel);
    const top = restore ? positions.current.get(key) ?? 0 : 0;
    window.scrollTo({ top, behavior: 'instant' });
    if (!contentActive) return;
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [key, type, contentActive]);

  return remember;
}
