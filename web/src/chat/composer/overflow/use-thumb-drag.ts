import { useRef, type PointerEvent, type RefObject } from 'react';

export function useThumbDrag(writer: RefObject<HTMLTextAreaElement | null>, thumb: number) {
  const drag = useRef<{ y: number; scroll: number } | null>(null);
  function start(event: PointerEvent<HTMLDivElement>) {
    if (!writer.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { y: event.clientY, scroll: writer.current.scrollTop };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const editor = writer.current,
      origin = drag.current;
    const travel = event.currentTarget.clientHeight * (1 - thumb);
    if (!origin || !editor || travel <= 0) return;
    editor.scrollTop =
      origin.scroll +
      ((event.clientY - origin.y) / travel) * (editor.scrollHeight - editor.clientHeight);
  }

  const release = () => {
    drag.current = null;
  };
  return {
    onPointerDown: start,
    onPointerMove: move,
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  };
}
