import { place } from './position';

export function observeBounds(panel) {
  function contain() {
    if (!panel.hasAttribute('data-positioned')) return;
    const rect = panel.getBoundingClientRect();
    place(panel, rect.left, rect.top);
  }
  const resize = new ResizeObserver(contain);
  resize.observe(panel);
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  window.addEventListener('resize', contain, options);
  window.visualViewport?.addEventListener('resize', contain, options);
  window.visualViewport?.addEventListener('scroll', contain, options);
  return () => {
    resize.disconnect();
    listeners.abort();
  };
}
