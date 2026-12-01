import { DragSlots } from './track';

export function readDragSlots(list, source) {
  const rows = Array.from(list.children, (row) => ({
    id: row.dataset.queueId,
    top: row.offsetTop,
    bottom: row.offsetTop + row.offsetHeight,
  }));
  return new DragSlots(rows, rows.findIndex((row) => row.id === source));
}
