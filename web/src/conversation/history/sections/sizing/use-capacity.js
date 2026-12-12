import { useLayoutEffect, useState } from "react";
import { measureCapacity } from "./measure";

export function useCapacity(root, content) {
  const [capacity, setCapacity] = useState(null);
  useLayoutEffect(() => {
    if (!root.current) return;
    const update = () => {
      const next = measureCapacity(root.current);
      setCapacity((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root.current);
    for (const node of root.current.querySelectorAll(".historySectionContent"))
      observer.observe(node);
    return () => observer.disconnect();
  }, [root, content]);
  return capacity;
}
