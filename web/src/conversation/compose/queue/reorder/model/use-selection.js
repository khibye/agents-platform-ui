import { useRef, useState } from 'react';
import { QueuePreview } from '../motion/preview';
import { moveCommand } from './order';

export function useSelection(ids, update) {
  const current = useRef(null);
  const preview = useRef(null);
  const pending = useRef(false);
  const [active, render] = useState(null);

  function set(next) {
    current.current = next;
    render(next);
  }
  function abort() {
    preview.current?.finish();
    preview.current = null;
    set(null);
  }
  function begin(source, grip) {
    if (pending.current) return false;
    preview.current?.finish();
    preview.current = new QueuePreview(grip, source);
    set({ source, target: source });
    return true;
  }
  function select(target, pointerDelta) {
    if (!target || !current.current) return;
    preview.current?.shift(target, pointerDelta);
    if (target !== current.current.target) set({ ...current.current, target });
  }
  async function drop(target = current.current?.target) {
    const pick = current.current;
    if (!pick || pending.current) return;
    const command = moveCommand(ids, pick.source, target);
    if (!command) return abort();
    select(target);
    const moving = preview.current;
    set(null);
    pending.current = true;
    try {
      await update(command);
    } finally {
      pending.current = false;
      requestAnimationFrame(() => {
        if (preview.current === moving) abort();
      });
    }
  }
  return { active, current, begin, select, drop, abort };
}
