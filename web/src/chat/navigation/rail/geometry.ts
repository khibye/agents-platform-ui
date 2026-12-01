export function nextMarker(key: string, current: number, count: number): number | null {
  switch (key) {
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    case 'ArrowUp':
      return Math.max(0, current - 1);
    case 'ArrowDown':
      return Math.min(count - 1, current + 1);
    default:
      return null;
  }
}

export function previewTop(
  stage: Pick<DOMRect, 'top' | 'bottom'>,
  markerCenter: number,
  height: number,
) {
  const inset = 6;
  return Math.max(
    stage.top + inset,
    Math.min(markerCenter - height / 2, stage.bottom - inset - height),
  );
}

/** Anchor positions are in document order. Find the last anchor above the reading edge. */
export function readingIndex(anchors: NodeListOf<HTMLElement>, edge: number): number {
  let low = 0;
  let high = anchors.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (anchors[middle].getBoundingClientRect().top <= edge) low = middle + 1;
    else high = middle;
  }
  return Math.max(0, low - 1);
}
