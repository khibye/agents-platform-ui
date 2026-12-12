import { useCallback, useRef } from 'react';
import { sendArrivalMotion } from '../arrival/play';
import { stepToLatest } from './trajectory/step';

const quietWindow = 180;
const acceptedWindow = 440;

function latestOffset(pane) {
  return Math.max(0, pane.scrollHeight - pane.clientHeight);
}

function rememberRows(pane) {
  if (latestOffset(pane) > 1) return [];
  const { top } = pane.getBoundingClientRect();
  return Array.from(pane.children, row => [row, row.getBoundingClientRect().top - top]);
}

function moveRows(pane, rows) {
  const { top, bottom } = pane.getBoundingClientRect();
  const shifts = rows.flatMap(([row, previous]) => {
    if (row.parentElement !== pane) return [];
    const next = row.getBoundingClientRect();
    const delta = Math.min(top + previous - next.top, Math.max(0, bottom - next.bottom));
    return Math.abs(delta) < 1 ? [] : [{ row, delta }];
  });
  return {
    distance: Math.max(12, ...shifts.map(({ delta }) => delta)),
    animations: shifts.map(({ row, delta }) => row.animate(
      [{ translate: `0 ${delta}px` }, { translate: '0 0' }],
      sendArrivalMotion,
    )),
  };
}

export function useSendHandoff(edge) {
  const pending = useRef(null);
  const rowMotion = useRef(null);
  const arrivalState = useCallback((node) => {
    const pane = node.parentElement;
    if (!pane) return 'skip';
    const bounds = node.getBoundingClientRect();
    const viewport = pane.getBoundingClientRect();
    if (bounds.top >= viewport.bottom) {
      return pending.current && edge.following ? 'waiting' : 'skip';
    }
    if (bounds.bottom <= viewport.top && !edge.following) return 'skip';
    const motion = rowMotion.current;
    const shortEntrance = motion?.animations.find(animation => animation.playState === 'running');
    if (shortEntrance) return { distance: motion.distance, alongside: shortEntrance };
    // The scroll already provides the main movement at the clip edge.
    return { distance: pending.current?.scrollFrame ? 6 : 12 };
  }, [edge]);
  function clear() {
    const send = pending.current;
    if (!send) return;
    cancelAnimationFrame(send.scrollFrame);
    cancelAnimationFrame(send.completionFrame);
    clearTimeout(send.releaseTimer);
    send.pane.removeAttribute('data-send-gliding');
    pending.current = null;
    edge.followSend = undefined;
  }

  function reset() {
    clear();
    rowMotion.current?.animations.forEach(animation => animation.cancel());
    rowMotion.current = null;
  }

  function glide(send) {
    const { pane } = send;
    if (send.scrollFrame) return;
    let position = { top: pane.scrollTop, velocity: 0, acceleration: 0 };
    if (latestOffset(pane) - position.top <= 1) {
      settle(send);
      return;
    }
    clearTimeout(send.releaseTimer);
    send.releaseTimer = 0;
    let previousFrame = performance.now();
    const step = now => {
      if (!edge.following) {
        clear();
        return;
      }
      const target = latestOffset(pane);
      position = stepToLatest(position, target, now - previousFrame);
      previousFrame = now;
      pane.scrollTop = position.top;
      edge.sync(pane);
      send.scrollFrame = position.top < target ? requestAnimationFrame(step) : 0;
      if (!send.scrollFrame) settle(send);
    };
    send.scrollFrame = requestAnimationFrame(step);
  }

  function settle(send) {
    if (!send.complete || send.releaseTimer) return;
    const delay = Math.min(quietWindow, send.releaseBy - performance.now());
    if (delay <= 0) {
      clear();
      return;
    }
    // The accepted bubble, composer and first reply layout can commit in
    // separate frames. Keep one scroll owner through that short handoff.
    send.releaseTimer = setTimeout(clear, delay);
  }

  function begin(pane, key) {
    reset();
    if (!pane) return () => {};
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const send = {
      pane, key, reduced, complete: false, completionFrame: 0, scrollFrame: 0, releaseTimer: 0,
      rows: reduced ? [] : rememberRows(pane),
    };
    pending.current = send;
    if (!reduced) {
      edge.followSend = () => glide(send);
      pane.setAttribute('data-send-gliding', '');
    }
    // Cancel any in-flight native scroll from a turn marker.
    pane.scrollTo({ top: reduced ? latestOffset(pane) : pane.scrollTop, behavior: 'instant' });
    edge.sync(pane);
    if (reduced) {
      // Briefly protect instant alignment from the browser's pending scroll events.
      send.completionFrame = requestAnimationFrame(() => {
        send.completionFrame = requestAnimationFrame(clear);
      });
      return () => {};
    }
    glide(send);
    return (accepted) => {
      if (pending.current !== send) return;
      send.releaseBy = performance.now() + (accepted ? acceptedWindow : 0);
      send.completionFrame = requestAnimationFrame(() => {
        send.complete = true;
        glide(send);
      });
    };
  }

  function accept(key) {
    const send = pending.current;
    if (!send) return false;
    const accepted = send.key !== key;
    if (accepted) {
      send.key = key;
      if (send.rows.length) rowMotion.current = moveRows(send.pane, send.rows);
      send.rows = [];
    }
    if (!send.reduced) glide(send);
    return accepted;
  }

  function observe(event) {
    if (pending.current && edge.following) edge.sync(event.currentTarget);
    else edge.observe(event.currentTarget);
  }

  function interrupt() {
    if (!pending.current && !rowMotion.current?.animations.some(animation => animation.playState === 'running')) return;
    reset();
    edge.detach();
  }

  function pointerDown(event) {
    if (event.target === event.currentTarget) edge.detach();
    interrupt();
  }

  return { begin, accept, observe, interrupt, pointerDown, reset, arrivalState };
}
