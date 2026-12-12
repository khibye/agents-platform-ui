import { useLayoutEffect } from "react";
import { autoUpdate, computePosition } from "@floating-ui/dom";
import { hintPlacement } from "./placement";

export function useHintPosition(panel, hint, dir, show) {
  useLayoutEffect(() => {
    if (!hint) return;
    const node = panel.current;
    const { anchor, options } = hintPlacement(hint, dir);
    let active = true;
    async function place() {
      if (!hint.button.isConnected) return show(null);
      const pos = await computePosition(anchor, node, options);
      if (active) {
        node.style.left = pos.x + "px";
        node.style.top = pos.y + "px";
        node.style.visibility = "visible";
      }
    }
    const stop = autoUpdate(anchor, node, place);
    return () => {
      active = false;
      stop();
    };
  }, [panel, hint, dir, show]);
}
