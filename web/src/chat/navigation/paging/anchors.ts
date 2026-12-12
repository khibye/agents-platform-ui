export interface ReaderAnchor { key: string; attribute: string; offset: number }
export function captureAnchor(pane: HTMLElement | null): ReaderAnchor | null {
  if (!pane) return null;
  const bounds = pane.getBoundingClientRect();
  const nodes = [...pane.querySelectorAll<HTMLElement>('[data-turn-anchor], [data-message-anchor]')];
  const node = nodes.find(node => node.getBoundingClientRect().bottom > bounds.top && node.getBoundingClientRect().top < bounds.bottom);
  if (!node) return null;
  const attribute = node.hasAttribute('data-turn-anchor') ? 'data-turn-anchor' : 'data-message-anchor';
  return { key: node.getAttribute(attribute)!, attribute, offset: node.getBoundingClientRect().top - bounds.top };
}
export function restoreAnchor(pane: HTMLElement | null, anchor: ReaderAnchor | null) {
  if (!pane || !anchor) return;
  const node = pane.querySelector<HTMLElement>(`[${anchor.attribute}="${CSS.escape(anchor.key)}"]`);
  if (node) pane.scrollTop += node.getBoundingClientRect().top - pane.getBoundingClientRect().top - anchor.offset;
}
