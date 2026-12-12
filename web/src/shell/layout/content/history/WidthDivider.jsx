import { useEffect, useRef } from "react";
import { resizePointer } from "../../../../ui/controls/resize/pointer";
import { widthDelta, clampWidth } from "./policy";

export function WidthDivider({ sizing, label }) {
  const cancel = useRef(null);
  useEffect(() => () => cancel.current?.(), []);
  const direction = document.documentElement.dir;
  function keyboard(event) {
    const delta = { ArrowLeft: -16, ArrowRight: 16, Home: -10000, End: 10000 }[
      event.key
    ];
    if (delta === undefined) return;
    event.preventDefault();
    sizing.preview(
      delta <= -10000
        ? 220
        : delta >= 10000
          ? clampWidth(480, innerWidth)
          : sizing.width + widthDelta(delta, direction),
    );
    sizing.commit();
  }
  function pointer(event) {
    cancel.current?.();
    const initial = sizing.width;
    cancel.current = resizePointer(
      event,
      (delta) => sizing.preview(initial + widthDelta(delta, direction)),
      sizing.commit,
      "clientX",
    );
  }

  return (
    <div
      className="historyWidthDivider"
      role="separator"
      aria-orientation="vertical"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={220}
      aria-valuemax={clampWidth(480, innerWidth)}
      aria-valuenow={Math.round(sizing.width)}
      onPointerDown={pointer}
      onKeyDown={keyboard}
    />
  );
}
