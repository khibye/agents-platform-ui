import { SECTION_HEADING_HEIGHT } from "./track/weights.js";

export function allocateSections(layout, available, capacities) {
  const heights = [0, 1, 2].map(() => SECTION_HEADING_HEIGHT);
  let remaining = Math.max(0, available - heights.length * SECTION_HEADING_HEIGHT);
  let active = [0, 1, 2].filter(
    (index) => !layout.collapsed[index] && capacities[index] > SECTION_HEADING_HEIGHT,
  );
  while (active.length && remaining > 0) {
    const weight = active.reduce(
      (sum, index) => sum + layout.weights[index],
      0,
    );
    const capped = active.filter(
      (index) =>
        (remaining * layout.weights[index]) / weight >=
        capacities[index] - heights[index],
    );
    if (!capped.length) {
      for (const index of active)
        heights[index] += (remaining * layout.weights[index]) / weight;
      break;
    }
    for (const index of capped) {
      remaining -= capacities[index] - heights[index];
      heights[index] = capacities[index];
    }
    active = active.filter((index) => !capped.includes(index));
  }
  return heights;
}
