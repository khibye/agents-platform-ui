import { useLayoutEffect, useRef } from "react";

/** The bounded stepper may have a disabled first button when the value is at its lower bound. */
export function useArgumentFocus(editing) {
  const region = useRef(null);
  useLayoutEffect(() => {
    if (!editing) return;
    const field = region.current?.querySelector(
      '.cm-content[contenteditable="true"],textarea:enabled,input:enabled,select:enabled,.stepper button:enabled',
    );
    const target = field ?? region.current?.querySelector("button:enabled");
    target?.focus({ preventScroll: true });
  }, [editing]);
  return region;
}
