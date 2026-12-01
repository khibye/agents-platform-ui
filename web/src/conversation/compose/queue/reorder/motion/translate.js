const running = new WeakMap();

export function paintedOffset(row) {
  return parseFloat(getComputedStyle(row).translate.split(' ')[1]) || 0;
}

export function translate(row, to, animate, from) {
  const next = to ? `0px ${to}px` : '';
  if (from === undefined && row.style.translate === next) return;
  const initial = from ?? (animate ? paintedOffset(row) : to);
  running.get(row)?.cancel();
  row.style.translate = next;
  if (!animate || Math.abs(initial - to) < 0.5) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const animation = row.animate(
    [{ translate: `0px ${initial}px` }, { translate: `0px ${to}px` }],
    { duration: 190, easing: 'cubic-bezier(.2,.75,.22,1)' },
  );
  running.set(row, animation);
}
