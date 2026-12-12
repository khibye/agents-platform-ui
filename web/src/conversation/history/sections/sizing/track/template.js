import { SECTION_HEADING_HEIGHT } from "./weights.js";

export function sectionTracks(layout, heights) {
  const heading = `${SECTION_HEADING_HEIGHT}px`;
  const rows = layout.weights.map((weight, index) => {
    if (heights) return `${heights[index]}px`;
    return layout.collapsed[index] ? heading : `minmax(${heading}, ${weight}fr)`;
  });
  return rows.join(" var(--history-separator-size) ");
}
