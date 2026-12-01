import type { LiveEdge } from '../live-edge';
import { ActivityAlignment } from './alignment';
import { pendingRevealLimit } from './pending';

export function observeActivity(pane: HTMLElement, edge: LiveEdge, signal: AbortSignal) {
  const alignment = new ActivityAlignment(pane);

  const movement = new ResizeObserver(() => edge.sync(pane));
  signal.addEventListener('abort', () => movement.disconnect(), { once: true });

  function beforeToggle(event: MouseEvent) {
    const button = event.target instanceof Element && event.target.closest('.activityToggle');
    if (!button) return;
    movement.disconnect();
    const region = document.getElementById(button.getAttribute('aria-controls') ?? '');
    const closing = button.getAttribute('aria-expanded') === 'true';
    if (closing && atBottom()) {
      alignment.release();
      edge.attach();
      edge.sync(pane);
      return;
    }
    const limit = closing ? undefined : pendingRevealLimit(pane, button);
    edge.inspect(pane, limit);
    if (region && limit) movement.observe(region);
    alignment.hold(button);
  }

  function atBottom() {
    return pane.scrollHeight - pane.clientHeight - pane.scrollTop <= 2;
  }

  pane.addEventListener('click', beforeToggle, { capture: true, signal });
  function reconcile() {
    if (!alignment.active) return;
    if (!edge.following && pane.querySelector('.activityDisclosure:not([data-phase="closed"])'))
      return;
    alignment.release();
    if (atBottom()) edge.attach();
  }

  return {
    reconcile,
    release: () => {
      movement.disconnect();
      alignment.release();
    },
  };
}
