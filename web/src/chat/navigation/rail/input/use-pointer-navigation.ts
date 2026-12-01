import { useRef, type PointerEvent } from 'react';
import type { usePreviewState } from '../preview/use-preview-state';

export function usePointerNavigation(
  preview: ReturnType<typeof usePreviewState>,
  jump: (index: number) => void,
) {
  const touch = useRef(false);
  function pointerMove(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (event.pointerType !== 'mouse') return;
    touch.current = false;
    preview.inspect(index);
  }
  function activate(index: number, keyboard: boolean) {
    if (touch.current && !keyboard) preview.inspect(index);
    else jump(index);
  }
  const navigation = {
    onPointerDown: (event: PointerEvent) => {
      touch.current = event.pointerType === 'touch';
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') preview.leave();
    },
  };
  return { navigation, markers: { activate, pointerMove } };
}
