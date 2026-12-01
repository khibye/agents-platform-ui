import { useState, type FocusEvent, type KeyboardEvent } from 'react';
import { usePointerNavigation } from './use-pointer-navigation';
import { nextMarker } from '../geometry';
import type { usePreviewState } from '../preview/use-preview-state';

export function useRailInput(
  preview: ReturnType<typeof usePreviewState>,
  active: number,
  count: number,
  reveal: (index: number) => HTMLButtonElement | undefined,
  jump: (index: number) => void,
) {
  const pointer = usePointerNavigation(preview, jump);
  const [restored, restore] = useState<number | null>(null);
  const tabStop = preview.index ?? restored ?? active;
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      reveal(tabStop)?.focus({ preventScroll: true });
      restore(tabStop);
      preview.close();
      return;
    }
    const index = nextMarker(event.key, tabStop, count);
    if (index === null) return;
    event.preventDefault();
    preview.inspect(index);
    reveal(index)?.focus({ preventScroll: true });
  }
  function onBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      restore(null);
      preview.close();
    }
  }
  return {
    tabStop,
    navigation: { onKeyDown, onBlur, ...pointer.navigation },
    markers: pointer.markers,
  };
}
