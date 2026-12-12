import { fitTrackWeights } from "../sizing/track/weights.js";

export const initialLayout = () => ({
  weights: [32, 48, 20],
  collapsed: [false, false, true],
});

export function readLayout(value) {
  try {
    const parsed = JSON.parse(value);
    if (
      parsed?.weights?.length === 3 &&
      parsed.weights.every((x) => Number.isFinite(x) && x > 0 && x <= 1000) &&
      parsed.collapsed?.length === 3 &&
      parsed.collapsed.every((x) => typeof x === "boolean")
    )
      return parsed;
  } catch {
    /* An unavailable or older preference uses the default layout. */
  }
  return initialLayout();
}

export function toggleSection(layout, index) {
  return {
    ...layout,
    collapsed: layout.collapsed.map((value, position) =>
      position === index ? !value : value,
    ),
  };
}

export function resizeLayout(
  layout,
  index,
  delta,
  heights,
  capacities = layout.weights.map(() => Infinity),
) {
  if (layout.collapsed[index] || layout.collapsed[index + 1]) return layout;
  const total = heights[index] + heights[index + 1];
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(delta))
    return layout;
  const firstCapacity = capacities[index];
  const secondCapacity = capacities[index + 1];
  const firstMinimum = Math.min(64, total / 2, firstCapacity);
  const secondMinimum = Math.min(64, total / 2, secondCapacity);
  const first = Math.max(
    Math.max(firstMinimum, total - secondCapacity),
    Math.min(
      Math.min(firstCapacity, total - secondMinimum),
      heights[index] + delta,
    ),
  );
  if (Math.abs(first - heights[index]) < 0.01) return layout;
  const next = [...heights];
  next[index] = first;
  next[index + 1] = total - first;
  return {
    ...layout,
    weights: fitTrackWeights(layout, next),
  };
}

