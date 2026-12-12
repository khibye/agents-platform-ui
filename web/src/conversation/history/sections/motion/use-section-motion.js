import { useLayoutEffect, useRef } from "react";

export function useSectionMotion(root, rows) {
  const start = useRef(null),
    active = useRef(null);
  useLayoutEffect(() => {
    const before = start.current;
    start.current = null;
    if (
      !before ||
      !root.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const after = getComputedStyle(root.current).gridTemplateRows;
    active.current = root.current.animate(
      [{ gridTemplateRows: before }, { gridTemplateRows: after }],
      {
        duration: 260,
        easing: "cubic-bezier(.2,.75,.25,1)",
      },
    );
    active.current.id = "history-sections";
    return () => active.current?.cancel();
  }, [rows, root]);
  return () => {
    if (!root.current) return;
    start.current = getComputedStyle(root.current).gridTemplateRows;
    active.current?.cancel();
  };
}
