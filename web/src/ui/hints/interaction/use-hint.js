import { useEffect, useState } from 'react';
import { HintDelay } from './HintDelay';
import { observeKeyboard } from './listeners/keyboard';
import { observePointer } from './listeners/pointer';

export function useHint(panel) {
  const [hint, show] = useState(null);
  useEffect(() => {
    const delay = new HintDelay(show);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    observePointer(panel, delay, options);
    observeKeyboard(delay, options);
    window.addEventListener('blur', () => delay.dismiss(), options);
    return () => {
      controller.abort();
      delay.dispose();
    };
  }, [panel]);
  return [hint, show];
}
