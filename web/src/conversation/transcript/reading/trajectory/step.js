const settlingRate = 0.03;

// Carry acceleration as well as velocity. A new layout target changes the
// trajectory gradually instead of changing the speed on that frame.
export function stepToLatest({ top, velocity, acceleration = 0 }, edge, milliseconds) {
  const settled = { top: edge, velocity: 0, acceleration: 0 };
  if (top >= edge) return settled;
  const interval = Math.min(32, Math.max(0, milliseconds));
  const offset = top - edge;
  const linear = velocity + settlingRate * offset;
  const curvature = acceleration + 2 * settlingRate * velocity + settlingRate ** 2 * offset;
  const distance = offset + (linear + curvature * interval / 2) * interval;
  const slope = linear + curvature * interval;
  const decay = Math.exp(-settlingRate * interval);
  const next = edge + distance * decay;
  if (edge - next <= 1) return settled;
  return {
    top: Math.max(top, next),
    velocity: (slope - settlingRate * distance) * decay,
    acceleration: (curvature - 2 * settlingRate * slope + settlingRate ** 2 * distance) * decay,
  };
}
