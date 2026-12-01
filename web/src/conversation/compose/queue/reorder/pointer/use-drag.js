import { useRef } from 'react';
import { QueueDrag } from './drag';

export function useQueueDrag(selection) {
  const gesture = useRef(null);
  const suppressClick = useRef(false);

  function cancel() {
    gesture.current?.dispose();
    gesture.current = null;
  }
  function start(event, id) {
    if (!event.isPrimary || event.button !== 0) return;
    cancel();
    suppressClick.current = false;
    gesture.current = new QueueDrag(event, id, {
      ...selection,
      begin(source, grip) {
        suppressClick.current = true;
        return selection.begin(source, grip);
      },
    });
  }
  function reset() {
    suppressClick.current = true;
    cancel();
  }
  return { start, reset, ignores: (event) => event.detail && suppressClick.current };
}
