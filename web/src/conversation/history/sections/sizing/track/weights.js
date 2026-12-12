export const SECTION_HEADING_HEIGHT = 32;

export function fitTrackWeights(layout, heights) {
  const bodies = heights.map((height, index) =>
    layout.collapsed[index] ? 0 : Math.max(0, height - SECTION_HEADING_HEIGHT),
  );
  const totalBody = bodies.reduce((sum, body) => sum + body, 0);
  const totalWeight = layout.weights.reduce(
    (sum, weight, index) => sum + (bodies[index] ? weight : 0),
    0,
  );
  return layout.weights.map((weight, index) =>
    bodies[index] ? (totalWeight * bodies[index]) / totalBody : weight,
  );
}
