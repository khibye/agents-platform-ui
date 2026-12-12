export const countDuration = 180;

export function countAt(start: number, end: number, elapsed: number) {
  const fraction = Math.min(1, Math.max(0, elapsed / countDuration));
  return Math.round(start + (end - start) * fraction);
}
