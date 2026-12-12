import { touchHold } from './input/touch-hold.js';
import { edgeVelocity } from './policy.js';

export function trackFolderDrag(event, { scroll, activate, hover, finish, accepts }) {
  const origin = { x: event.clientX, y: event.clientY };
  let point = origin,
    active = false,
    frame = 0,
    target = null,
    stopped = false,
    direction = 0;
  const pointerId = event.pointerId;
  const touch = event.pointerType === 'touch';
  function begin() {
    if (!stopped && !active) {
      active = true;
      activate();
    }
  }
  const clearHold = touchHold(event, begin, () => active);
  const abort = () => end(false);
  const key = (next) => {
    if (next.key === 'Escape') {
      next.preventDefault();
      abort();
    }
  };
  function locate() {
    const element = document.elementFromPoint(point.x, point.y)?.closest('[data-folder-drop]');
    const next = element && scroll.current?.contains(element) ? element : null;
    if (target !== next) {
      target?.removeAttribute('data-drop-hover');
      target = next && accepts(next.dataset.folderDrop) ? next : null;
      target?.setAttribute('data-drop-hover', 'true');
      hover(target?.dataset.folderDrop);
    }
  }
  function tick() {
    if (stopped) return;
    if (active && scroll.current) {
      const label = document.querySelector('[data-folder-drag-label]');
      if (label) {
        label.style.left = Math.min(point.x + 12, window.innerWidth - label.offsetWidth - 8) + 'px';
        label.style.top = Math.min(point.y + 12, window.innerHeight - label.offsetHeight - 8) + 'px';
      }
      const inner = document
        .elementFromPoint(point.x, point.y)
        ?.closest('.historySectionBody, .historyFolders');
      const container = inner && scroll.current.contains(inner) ? inner : scroll.current;
      const velocity = edgeVelocity(point, container.getBoundingClientRect());
      if (Math.sign(velocity) === direction) container.scrollTop += velocity;
      locate();
    }
    frame = requestAnimationFrame(tick);
  }
  function move(next) {
    if (next.pointerId !== pointerId) return;
    const delta = next.clientY - point.y;
    if (Math.abs(delta) > 1) direction = Math.sign(delta);
    point = { x: next.clientX, y: next.clientY };
    const distance = Math.hypot(point.x - origin.x, point.y - origin.y);
    if (!active && touch && distance > 8) return abort();
    if (!active && !touch && distance >= 6) begin();
    if (active) {
      next.preventDefault();
      locate();
    }
  }
  function end(drop) {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    clearHold();
    target?.removeAttribute('data-drop-hover');
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', abort);
    window.removeEventListener('blur', abort);
    window.removeEventListener('keydown', key);
    if (active) {
      const suppress = (click) => {
        click.preventDefault();
        click.stopPropagation();
      };
      window.addEventListener('click', suppress, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', suppress, true), 0);
    }
    finish(active && drop ? target?.dataset.folderDrop : undefined);
  }
  function release(next) {
    if (next.pointerId !== pointerId) return;
    if (active) {
      point = { x: next.clientX, y: next.clientY };
      locate();
    }
    end(true);
  }
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', abort);
  window.addEventListener('blur', abort);
  window.addEventListener('keydown', key);
  frame = requestAnimationFrame(tick);
  return abort;
}
