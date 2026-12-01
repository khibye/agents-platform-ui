export function focusSelectedDestination(panel) {
  if (!panel) return;
  const item = panel.querySelector('[aria-current="page"]') ?? panel.querySelector('a, button');
  if (!item) return;
  item.focus({ preventScroll: true });
  const viewport = panel.getBoundingClientRect();
  const target = item.getBoundingClientRect();
  if (target.bottom > viewport.bottom) panel.scrollTop += target.bottom - viewport.bottom + 6;
  else if (target.top < viewport.top) panel.scrollTop -= viewport.top - target.top + 6;
}
