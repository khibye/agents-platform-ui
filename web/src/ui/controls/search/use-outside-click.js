import { useEffect } from 'react';

export function useOutsideClick(container, close) {
  useEffect(() => {
    if (!close) return;
    function closeIfOutside(event) {
      if (event.target instanceof Element && event.target.closest('.searchTrigger')) return;
      if (!container.current?.contains(event.target)) close();
    }
    document.addEventListener('click', closeIfOutside);
    return () => document.removeEventListener('click', closeIfOutside);
  }, [container, close]);
}
