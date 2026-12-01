import { keyboardIndex } from './order';
import { revealRow } from '../pointer/list';

export function queueKey(event, ids, selection, cancel) {
  const pick = selection.current.current;
  if (!pick) return;
  if (event.key === 'Escape' || event.key === 'Tab') {
    cancel();
    if (event.key === 'Escape') event.preventDefault();
    return;
  }
  const index = keyboardIndex(event.key, ids.indexOf(pick.target), ids.length);
  if (index === null) return;
  event.preventDefault();
  selection.select(ids[index]);
  revealRow(event.currentTarget.closest('.queue'), ids[index]);
}
