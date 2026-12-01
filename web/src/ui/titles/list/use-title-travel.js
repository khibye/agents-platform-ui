import { useLayoutEffect } from 'react';

function updateTravel(viewport, content) {
  const distance = Math.max(0, content.offsetWidth - viewport.clientWidth);
  const towardEnd = getComputedStyle(viewport).direction === 'rtl' ? 1 : -1;
  viewport.toggleAttribute('data-overflow', distance > 1);
  viewport.style.setProperty('--travel', towardEnd * distance + 'px');
  viewport.style.setProperty('--travel-time', Math.max(1.5, distance / 32) + 's');
}

export function useTitleTravel(windowRef, textRef, title) {
  useLayoutEffect(() => {
    const viewport = windowRef.current,
      content = textRef.current;
    const measure = () => updateTravel(viewport, content);
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(content);
    measure();
    return () => observer.disconnect();
  }, [windowRef, textRef, title]);
}
