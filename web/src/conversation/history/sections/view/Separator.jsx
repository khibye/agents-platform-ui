import { useEffect, useRef } from "react";
import { resizePointer } from "../../../../ui/controls/resize/pointer";

export function Separator({
  index,
  layout,
  measure,
  capacities,
  resize,
  commit,
  label,
  controls,
}) {
  const cancel = useRef(null);
  useEffect(() => () => cancel.current?.(), []);
  const disabled = layout.collapsed[index] || layout.collapsed[index + 1];
  function keyboard(event) {
    const delta = { ArrowUp: -16, ArrowDown: 16, Home: -10000, End: 10000 }[
      event.key
    ];
    if (disabled || delta === undefined) return;
    event.preventDefault();
    resize(layout, index, delta, measure(), true, capacities);
  }
  function pointer(event) {
    if (disabled) return;
    cancel.current?.();
    const bounds = measure();
    let resized = false;
    cancel.current = resizePointer(
      event,
      (delta) => {
        resized = resize(layout, index, delta, bounds, false, capacities);
      },
      () => {
        if (resized) commit();
      },
    );
  }
  return (
    <div
      className="historySectionSeparator"
      role="separator"
      tabIndex={disabled ? -1 : 0}
      aria-orientation="horizontal"
      aria-label={label}
      aria-disabled={disabled}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(
        (100 * layout.weights[index]) /
          (layout.weights[index] + layout.weights[index + 1]),
      )}
      aria-controls={controls}
      onKeyDown={keyboard}
      onPointerDown={pointer}
    />
  );
}
