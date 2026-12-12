import { useEffect, useRef, useState } from 'react';
import { observeNavigationFocus } from '../../../../ui/controls/focus/navigation';

export function useNavigationFocus() {
  const ref = useRef(null);
  const [navigated, setNavigated] = useState(false);
  useEffect(() => observeNavigationFocus(ref.current, setNavigated), []);
  return { ref, 'data-keyboard-focus': navigated || undefined };
}
