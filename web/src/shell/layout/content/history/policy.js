export function clampWidth(width, viewport) {
  const maximum = Math.max(
    220,
    Math.min(480, viewport <= 820 ? viewport * 0.84 : viewport - 420),
  );
  return Math.max(220, Math.min(maximum, Number.isFinite(width) ? width : 267));
}
export const widthDelta = (distance, direction) =>
  direction === "rtl" ? -distance : distance;
