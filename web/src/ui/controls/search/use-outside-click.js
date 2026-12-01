import { useEffect } from 'react';

export function useOutsideClick(container, close) {
  useEffect(() => {
    function closeIfOutside(event) {
      if (!container.current?.contains(event.target)) close();
    }
    document.addEventListener('click', closeIfOutside, true);
    return () => document.removeEventListener('click', closeIfOutside, true);
  }, [container, close]);
}
