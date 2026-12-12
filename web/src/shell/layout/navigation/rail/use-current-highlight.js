import { useLayoutEffect, useRef } from 'react';

function alignHighlight(highlight) {
  const container = highlight.parentElement;
  const current = container.querySelector('[aria-current="page"]');

  if (current?.offsetParent !== container) {
    highlight.hidden = true;
    return;
  }

  highlight.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`;
  highlight.style.width = `${current.offsetWidth}px`;
  highlight.style.height = `${current.offsetHeight}px`;
  highlight.hidden = false;
}

export function useCurrentHighlight() {
  const ref = useRef(null);

  useLayoutEffect(() => {
    alignHighlight(ref.current);
  });

  useLayoutEffect(() => {
    const highlight = ref.current;
    const observer = new ResizeObserver(() => alignHighlight(highlight));
    observer.observe(highlight.parentElement);
    return () => observer.disconnect();
  }, []);

  return ref;
}
