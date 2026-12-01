import { useLayoutEffect, useRef } from 'react';

export function useMarkerScroll(active: number, chatId: string) {
  const rail = useRef<HTMLDivElement>(null);

  function reveal(index: number) {
    const node = rail.current;
    const marker = node?.children[index] as HTMLButtonElement | undefined;
    if (!node || !marker) return;
    const top = marker.offsetTop,
      bottom = top + marker.offsetHeight;
    if (top < node.scrollTop) node.scrollTop = top;
    else if (bottom > node.scrollTop + node.clientHeight)
      node.scrollTop = bottom - node.clientHeight;
    return marker;
  }

  useLayoutEffect(() => {
    reveal(active);
  }, [active, chatId]);
  return { rail, reveal };
}
