import { useLayoutEffect, useRef, useState } from 'react';

export function useDisclosure() {
  const [phase, setPhase] = useState('closed');
  const region = useRef(null);
  const expanded = phase === 'open';

  useLayoutEffect(() => {
    if (phase !== 'closing') return;
    const transition = region.current
      ?.getAnimations()
      .find((animation) => animation.transitionProperty === 'grid-template-rows');
    if (!transition) {
      setPhase('closed');
      return;
    }

    let current = true;
    const settle = () => {
      if (current) setPhase('closed');
    };
    transition.finished.then(settle, settle);
    return () => {
      current = false;
    };
  }, [phase]);

  return { region, expanded, phase, toggle: () => setPhase(expanded ? 'closing' : 'open') };
}
