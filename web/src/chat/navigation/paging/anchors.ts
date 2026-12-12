interface ReaderAnchor { key: string; attribute: string; offset: number }
const selector = '[data-turn-anchor], [data-message-anchor]';

function readerPosition(pane: HTMLElement) {
  const bounds = pane.getBoundingClientRect();
  const nodes = [...pane.querySelectorAll<HTMLElement>(selector)];
  const first = nodes.findIndex(node => {
    const box = node.getBoundingClientRect();
    return box.bottom > bounds.top && box.top < bounds.bottom;
  });
  return { nodes, first, top: bounds.top };
}

function anchorFor(node: HTMLElement, offset: number): ReaderAnchor {
  const attribute = node.hasAttribute('data-turn-anchor') ? 'data-turn-anchor' : 'data-message-anchor';
  return { key: node.getAttribute(attribute)!, attribute, offset };
}

export function captureAnchor(pane: HTMLElement | null): ReaderAnchor | null {
  if (!pane) return null;
  const { nodes, first, top } = readerPosition(pane);
  return first < 0 ? null : anchorFor(nodes[first], nodes[first].getBoundingClientRect().top - top);
}

export function captureReplacementAnchors(pane: HTMLElement | null): ReaderAnchor[] {
  if (!pane || pane.scrollHeight - pane.clientHeight - pane.scrollTop <= 2) return [];
  const { nodes, first, top } = readerPosition(pane);
  if (first < 0) return [];
  const offset = nodes[first].getBoundingClientRect().top - top;
  return nodes.slice(0, first + 1).reverse()
    .map((node, index) => anchorFor(node, index === 0 ? offset : Math.max(0, offset)));
}

export function restoreAnchor(pane: HTMLElement | null, anchor: ReaderAnchor | null) {
  if (!pane || !anchor) return false;
  const node = pane.querySelector<HTMLElement>(`[${anchor.attribute}="${CSS.escape(anchor.key)}"]`);
  if (!node) return false;
  pane.scrollTop += node.getBoundingClientRect().top - pane.getBoundingClientRect().top - anchor.offset;
  return true;
}
