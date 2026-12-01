import { useEffect, useLayoutEffect } from 'react';
import { queueKey } from './model/keys';
import { useSelection } from './model/use-selection';
import { useQueueDrag } from './pointer/use-drag';

export function useReorder(chat, rows, editing, update) {
  const ids = rows.map((item) => item.id);
  const selection = useSelection(
    chat.queue.map((item) => item.id),
    update,
  );
  const drag = useQueueDrag(selection);
  const locked = chat.state === 'approval';
  const disabled = locked || ids.length < 2;

  function cancel() {
    drag.reset();
    selection.abort();
  }
  useLayoutEffect(() => {
    selection.abort();
    return drag.reset;
  }, [chat.id, chat.queueRevision, locked, editing]);

  useEffect(() => {
    if (!selection.active) return;
    function outside(event) {
      if (!event.target.closest?.('.queueGrip')) cancel();
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [selection.active?.source]);

  function click(event, id) {
    if (disabled || drag.ignores(event)) return;
    const pick = selection.current.current;
    if (!pick) selection.begin(id, event.currentTarget);
    else selection.drop(id === pick.source ? pick.target : id);
  }
  function grip(id) {
    return {
      disabled,
      source: selection.active?.source === id,
      position: ids.indexOf(id) + 1,
      onClick: (event) => click(event, id),
      onKeyDown: (event) => queueKey(event, ids, selection, cancel),
      onPointerDown: (event) => {
        if (!disabled) drag.start(event, id);
      },
    };
  }
  return { grip, position: ids.indexOf(selection.active?.target) + 1 };
}
