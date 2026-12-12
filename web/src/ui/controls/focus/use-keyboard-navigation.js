import { useEffect } from 'react';
import { observeNavigationFocus } from './navigation';

export function useKeyboardNavigation() {
  useEffect(() => {
    const root = document.documentElement;
    const stop = observeNavigationFocus(root, active => root.toggleAttribute('data-keyboard-navigation', active), () => true);
    return () => { stop(); root.removeAttribute('data-keyboard-navigation'); };
  }, []);
}
