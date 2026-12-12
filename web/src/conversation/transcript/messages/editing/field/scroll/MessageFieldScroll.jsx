import { useLayoutEffect, useRef } from "react";
import { useThumbDrag } from "../../../../../../chat/composer/overflow/use-thumb-drag";
import "../../../../../../ui/controls/scroll/scroll-region.css";
import "./scroll.css";

// The native textarea owns selection, keyboard navigation and all scrolling.
// An extra Radix viewport here would give the same text two scroll positions.
export function MessageFieldScroll({ field, fraction, position }) {
  const track = useRef(null);
  const thumb = Math.max(0.1, fraction);
  const drag = useThumbDrag(field, thumb);
  const visible = fraction < 0.995;
  useLayoutEffect(() => {
    const bar = track.current;
    if (!bar) return;
    const wheel = (event) => {
      if (event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      const node = field.current;
      const units = [
        1,
        parseFloat(getComputedStyle(node).lineHeight),
        node.clientHeight,
      ];
      node.scrollTop += event.deltaY * units[event.deltaMode];
    };
    bar.addEventListener("wheel", wheel, { passive: false });
    return () => bar.removeEventListener("wheel", wheel);
  }, [field, visible]);
  if (!visible) return null;
  return (
    <div ref={track} className="overlayScrollbar" aria-hidden="true" {...drag}>
      <span
        className="overlayScrollThumb"
        style={{
          blockSize: `${thumb * 100}%`,
          insetBlockStart: `${(1 - thumb) * position * 100}%`,
        }}
      />
    </div>
  );
}
