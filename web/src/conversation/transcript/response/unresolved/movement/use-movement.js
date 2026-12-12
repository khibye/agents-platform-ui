import { useEffect, useRef } from 'react';
import { place, moveWithKeys, switchSide } from './position';
import { observeBounds } from './contain';

export function useMovement() {
  const header = useRef(null);
  const gesture = useRef(null);
  const dragged = useRef(false);
  const sheet = () => header.current.closest('.readingSheet');

  useEffect(() => observeBounds(sheet()), []);

  function pointerDown(event) {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('.readingClose')) return;
    const rect = sheet().getBoundingClientRect();
    const target = header.current;
    target.setPointerCapture(event.pointerId);
    dragged.current = false;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, rect };
  }

  function pointerMove(event) {
    const start = gesture.current;
    if (event.pointerId !== start?.id) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!dragged.current && Math.hypot(dx, dy) < 4) return;
    dragged.current = true;
    place(sheet(), start.rect.left + dx, start.rect.top + dy);
  }

  function finish(event) {
    if (event.pointerId !== gesture.current?.id) return;
    if (event.type === 'pointerup' && dragged.current) pointerMove(event);
    gesture.current = null;
  }

  return {
    header: {
      ref: header,
      onPointerDown: pointerDown,
      onPointerMove: pointerMove,
      onPointerUp: finish,
      onLostPointerCapture: finish,
      onPointerCancel: finish,
      onKeyDown: (event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          switchSide(sheet());
        } else moveWithKeys(sheet(), event);
      },
    },
  };
}
