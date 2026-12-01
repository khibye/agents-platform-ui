export function moveCommand(ids: string[], source: string, target: string) {
  const index = ids.indexOf(target);
  if (source === target || index < 0 || !ids.includes(source)) return null;
  return { action: 'move', id: source, index };
}

export function keyboardIndex(key: string, index: number, count: number) {
  switch (key) {
    case 'ArrowUp':
      return Math.max(0, index - 1);
    case 'ArrowDown':
      return Math.min(count - 1, index + 1);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
