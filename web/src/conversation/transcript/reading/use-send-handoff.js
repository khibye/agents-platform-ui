import { useRef } from 'react';

export function useSendHandoff(edge) {
  const pending = useRef(null);
  function begin() {
    const token = {};
    pending.current = token;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (pending.current === token) pending.current = null;
    }));
  }
  function observe(event) {
    if (pending.current && edge.following) edge.sync(event.currentTarget);
    else edge.observe(event.currentTarget);
  }
  function cancel(event) {
    pending.current = null;
    if (event?.target === event?.currentTarget) edge.detach();
  }
  return { begin, observe, cancel };
}
