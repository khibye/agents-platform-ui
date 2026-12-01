type Slot = { top: number; height: number };

export function displacement(rows: Slot[], source: number, target: number, index: number) {
  if (source === target) return 0;
  const from = rows[source];
  const to = rows[target];
  if (index === source) {
    const offset = to.top - from.top;
    return source < target ? offset + to.height - from.height : offset;
  }
  if (source < index && index <= target) return -from.height;
  if (target <= index && index < source) return from.height;
  return 0;
}
