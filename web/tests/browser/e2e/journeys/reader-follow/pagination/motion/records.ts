import type { Page } from "@playwright/test";

interface Frame {
  opacity: number;
  shift: number;
  effectiveOpacity: number;
  overlap: number;
  remaining: number;
  visible: boolean;
}
interface Arrival {
  key: string | null;
  duration: number;
  frames: Frame[];
}
declare global {
  interface Window {
    arrivalFrames: Arrival[];
  }
}

export async function recordArrivals(page: Page) {
  await page.addInitScript(() => {
    const original = Element.prototype.animate;
    window.arrivalFrames = [];
    Element.prototype.animate = function (frames, options) {
      const animation = original.call(this, frames, options);
      if (!this.matches(".question[data-arriving-message]")) return animation;
      const node = this;
      const record: Arrival = {
        key: node.getAttribute("data-turn-anchor"),
        duration:
          typeof options === "number" ? options : Number(options?.duration),
        frames: [],
      };
      window.arrivalFrames.push(record);
      function sample() {
        const style = getComputedStyle(node);
        const pane = document.querySelector(".transcript")!;
        const dock = document.querySelector(".dock")!.getBoundingClientRect();
        const bounds = node.getBoundingClientRect();
        const viewport = pane.getBoundingClientRect();
        const clips = /^(auto|scroll|hidden|clip)$/.test(getComputedStyle(pane).overflowY);
        const paintedBottom = clips ? Math.min(bounds.bottom, viewport.bottom) : bounds.bottom;
        const paintedTop = clips ? Math.max(bounds.top, viewport.top) : bounds.top;
        let effectiveOpacity = 1;
        for (
          let ancestor: Element | null = node;
          ancestor;
          ancestor = ancestor.parentElement
        )
          effectiveOpacity *= Number(getComputedStyle(ancestor).opacity);
        record.frames.push({
          opacity: Number(style.opacity),
          shift: new DOMMatrix(style.transform).m42,
          effectiveOpacity,
          overlap: Math.max(0, paintedBottom - Math.max(paintedTop, dock.top)),
          remaining: pane.scrollHeight - pane.clientHeight - pane.scrollTop,
          visible:
            paintedBottom > paintedTop,
        });
        if (animation.playState === "running" || record.frames.length < 2)
          requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
      return animation;
    };
  });
}
export async function arrivalCount(page: Page) {
  return page.evaluate(() => window.arrivalFrames.length);
}

// Give a newly mounted message the same frame opportunity as a real delivery.
export async function settledArrivalCount(page: Page) {
  return page.evaluate(async () => {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    return window.arrivalFrames.length;
  });
}
