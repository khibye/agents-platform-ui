import { SECTION_HEADING_HEIGHT } from "./track/weights.js";

export function measureCapacity(root) {
  const capacities = [...root.querySelectorAll(".historySectionBody")].map(
    (body) => {
      const host = body.closest(".scrollRegion") ?? body;
      const saved = [host.style.cssText, body.style.cssText];
      if (body.hidden) {
        host.style.display = "block";
        Object.assign(body.style, {
          display: "block",
          position: "absolute",
          visibility: "hidden",
          inlineSize: `${root.clientWidth}px`,
        });
      }
      const size =
        SECTION_HEADING_HEIGHT +
        body.querySelector(".historySectionContent").getBoundingClientRect()
          .height;
      if (body.hidden) {
        host.style.cssText = saved[0];
        body.style.cssText = saved[1];
      }
      return Math.ceil(size);
    },
  );
  const separator =
    parseFloat(
      getComputedStyle(root).getPropertyValue("--history-separator-size"),
    ) || 10;
  return {
    available: Math.max(
      capacities.length * SECTION_HEADING_HEIGHT,
      root.clientHeight - (capacities.length - 1) * separator,
    ),
    capacities,
  };
}
