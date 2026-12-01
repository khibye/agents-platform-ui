import { useLayoutEffect } from 'react';
import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';

function preferredSide(hint, dir) {
  if (hint.button.dataset.hintSide === 'right') return 'right';
  if (!hint.full || !hint.button.matches('.thread')) return 'bottom';
  return dir === 'rtl' ? 'left' : 'right';
}

export function useHintPosition(panel, hint, dir, show) {
  useLayoutEffect(() => {
    if (!hint) return;
    const node = panel.current;
    let active = true;
    async function place() {
      if (!hint.button.isConnected) return show(null);
      const pos = await computePosition(hint.button, node, {
        placement: preferredSide(hint, dir),
        strategy: 'fixed',
        middleware: [offset(7), flip(), shift({ padding: 10 })],
      });
      if (active) {
        node.style.left = pos.x + 'px';
        node.style.top = pos.y + 'px';
        node.style.visibility = 'visible';
      }
    }
    const stop = autoUpdate(hint.button, node, place);
    return () => {
      active = false;
      stop();
    };
  }, [panel, hint, dir, show]);
}
