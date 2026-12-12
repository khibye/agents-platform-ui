import type { RefObject } from 'react';
import { scrollBehavior } from '../../../../scroll/metrics.ts';

export interface Destination {
  top: number | null;
  start: number;
  arrived: boolean;
}

function align(pane: HTMLElement, anchor: HTMLElement, jump: Destination, unloaded: boolean) {
  const top =
    pane.scrollTop + anchor.getBoundingClientRect().top - pane.getBoundingClientRect().top - 20;
  const limit = Math.max(0, pane.scrollHeight - pane.clientHeight);
  jump.top = Math.min(Math.max(0, top), limit);
  const behavior = scrollBehavior();
  if (unloaded && behavior === 'smooth')
    pane.scrollTop = Math.min(limit, jump.top + pane.clientHeight / 2);
  jump.start = pane.scrollTop;
  pane.scrollTo({ top: jump.top, behavior });
  jump.arrived = Math.abs(pane.scrollTop - jump.top) < 1;
  pane.focus({ preventScroll: true });
}

export async function jumpToTurn(
  pane: HTMLElement,
  key: string,
  target: RefObject<Destination | null>,
  cancel: () => void,
  ensure?: (key: string) => Promise<boolean>,
) {
  const jump: Destination = { top: null, start: pane.scrollTop, arrived: false };
  target.current = jump;
  const selector = `[data-turn-anchor="${CSS.escape(key)}"]`;
  const anchor = pane.querySelector<HTMLElement>(selector);
  if (anchor) return align(pane, anchor, jump, false);

  if (ensure && !(await ensure(key))) {
    if (target.current === jump) cancel();
    return;
  }
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  if (target.current !== jump) return;
  const loaded = pane.querySelector<HTMLElement>(selector);
  if (!loaded) return cancel();
  align(pane, loaded, jump, true);
}
