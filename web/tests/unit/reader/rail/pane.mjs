import { trackPosition } from '../../../../src/chat/navigation/rail/markers/position/track.ts';
import { jumpToTurn } from '../../../../src/chat/navigation/rail/markers/position/jump.ts';

export function fixture(t, reduced = false) {
  globalThis.matchMedia = () => ({ matches: reduced });
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  globalThis.CSS = { escape: (key) => key };
  globalThis.requestAnimationFrame = (callback) => queueMicrotask(callback);
  const pane = new EventTarget();
  const items = Array.from({ length: 10 }, (_, i) => ({ key: String(i) }));
  const anchors = items.map(({ key }, index) => ({
    getAttribute: () => key,
    getBoundingClientRect: () => ({ top: index * 100 + 20 - pane.scrollTop }),
  }));
  const loaded = new Set(items.slice(1).map((item) => item.key));
  const calls = [];
  const updates = [];
  Object.assign(pane, {
    scrollHeight: 1000,
    clientHeight: 200,
    scrollTop: 800,
    querySelectorAll: () => anchors.filter((anchor) => loaded.has(anchor.getAttribute())),
    querySelector: (selector) => {
      const key = selector.split('"')[1];
      return loaded.has(key) ? anchors[Number(key)] : null;
    },
    getBoundingClientRect: () => ({ top: 0 }),
    focus() {},
    scrollTo(request) {
      calls.push(request);
      if (request.behavior === 'instant') pane.scrollTop = request.top;
    },
  });
  const target = { current: null };
  const tracker = trackPosition(pane, target, (index) => updates.push(index), items);
  t.after(() => {
    tracker.dispose();
    for (const name of ['matchMedia', 'ResizeObserver', 'CSS', 'requestAnimationFrame'])
      delete globalThis[name];
  });
  return {
    calls,
    updates,
    loaded,
    pane,
    jump: (index, ensure) => jumpToTurn(pane, String(index), target, tracker.cancel, ensure),
    frame(top) {
      pane.scrollTop = top;
      pane.dispatchEvent(new Event('scroll'));
    },
  };
}
