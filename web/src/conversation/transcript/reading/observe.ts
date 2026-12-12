import { observeActivity } from './activity/anchor';
import type { LiveEdge } from './live-edge';

export function observeTranscript(pane: HTMLElement, edge: LiveEdge, interruptSend: () => void) {
  const handlers = new AbortController();
  const activity = observeActivity(pane, edge, handlers.signal);
  const sync = () => {
    activity.reconcile();
    edge.sync(pane);
  };
  const resize = new ResizeObserver(sync);
  resize.observe(pane);
  const content = new MutationObserver(sync);
  content.observe(pane, {
    subtree: true,
    childList: true,
    characterData: true,
  });

  // Consume reading intent before a streamed render can align the pane again.
  const wheel = (event: WheelEvent) => {
    if (!event.deltaY) return;
    interruptSend();
    edge.navigate(pane, event.deltaY > 0);
  };
  let touchY = 0;
  const touchStart = (event: TouchEvent) => {
    touchY = event.touches[0]?.clientY ?? 0;
  };
  const touchMove = (event: TouchEvent) => {
    const next = event.touches[0]?.clientY ?? touchY;
    if (next !== touchY) {
      interruptSend();
      edge.navigate(pane, next < touchY);
    }
    touchY = next;
  };
  const key = (event: KeyboardEvent) => {
    const up = ['PageUp', 'Home', 'ArrowUp'].includes(event.key);
    const down = ['PageDown', 'End', 'ArrowDown'].includes(event.key);
    if (!up && !down && event.key !== ' ') return;
    interruptSend();
    edge.navigate(pane, down || (event.key === ' ' && !event.shiftKey));
  };
  const options = { passive: true, signal: handlers.signal };
  pane.addEventListener('wheel', wheel, options);
  pane.addEventListener('touchstart', touchStart, options);
  pane.addEventListener('touchmove', touchMove, options);
  pane.addEventListener('keydown', key, options);
  function dispose() {
    resize.disconnect();
    content.disconnect();
    handlers.abort();
  }
  return { dispose, release: activity.release };
}
