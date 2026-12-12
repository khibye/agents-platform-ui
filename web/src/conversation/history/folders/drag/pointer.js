import { touchHold } from './input/touch-hold.js';
import { edgeVelocity } from './policy.js';

function dropElement(hit) {
  const zone = hit?.closest('[data-folder-drop], .folderBranch');
  return zone?.matches('.folderBranch')
    ? zone.querySelector(':scope > [data-folder-drop]')
    : zone;
}

export function trackFolderDrag(event, { scroll, activate, hover, finish, accepts, snapshot }) {
  const origin = { x: event.clientX, y: event.clientY };
  let point = origin,
    active = false,
    frame = 0,
    target = null,
    stopped = false,
    direction = 0;
  const pointerId = event.pointerId;
  const touch = event.pointerType === 'touch';
  const rail = scroll.current;
  let lastZone, lastSnapshot;
  function begin() {
    if (!stopped && !active) {
      active = true;
      rail?.setAttribute('data-folder-dragging', '');
      activate();
      frame = requestAnimationFrame(tick);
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
  function locate(hit, recheck = false) {
    const element = dropElement(hit);
    const state = snapshot();
    if (!recheck && lastZone === element && lastSnapshot === state) return;
    lastZone = element;
    lastSnapshot = state;
    const next = element && rail?.contains(element) && accepts(element.dataset.folderDrop) ? element : null;
    if (target === next) return;
    target?.removeAttribute('data-drop-hover');
    target = next;
    target?.setAttribute('data-drop-hover', 'true');
    hover(target?.dataset.folderDrop);
  }
  function tick() {
    if (stopped) return;
    if (rail) {
      const label = document.querySelector('[data-folder-drag-label]');
      if (label) {
        const x = Math.min(point.x + 12, window.innerWidth - label.offsetWidth - 8);
        const y = Math.min(point.y + 12, window.innerHeight - label.offsetHeight - 8);
        label.style.transform = `translate3d(${x}px,${y}px,0)`;
        label.style.visibility = 'visible';
      }
      const hit = document.elementFromPoint(point.x, point.y);
      const inner = hit?.closest('.historySectionBody, .historyFolders');
      const container = inner && rail.contains(inner) ? inner : rail;
      const velocity = edgeVelocity(point, container.getBoundingClientRect());
      if (velocity && Math.sign(velocity) === direction) {
        container.scrollTop += velocity;
        locate(document.elementFromPoint(point.x, point.y));
      } else {
        locate(hit);
      }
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
    if (active) next.preventDefault();
  }
  function end(drop) {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    clearHold();
    rail?.removeAttribute('data-folder-dragging');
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
      locate(document.elementFromPoint(point.x, point.y), true);
    }
    end(true);
  }
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', abort);
  window.addEventListener('blur', abort);
  window.addEventListener('keydown', key);
  return abort;
}
