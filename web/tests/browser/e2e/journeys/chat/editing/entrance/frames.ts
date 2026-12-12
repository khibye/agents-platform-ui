import type { Locator } from "@playwright/test";

export async function sampleEditMotion(
  question: Locator,
  action: "open" | "close",
) {
  return question.evaluate(async (row, action) => {
    const dock = document.querySelector(".dock")!;
    const rail = document.querySelector(".turnMarks")!;
    const pane = document.querySelector(".transcript")!;
    function sample() {
      const rect = row.getBoundingClientRect();
      const button = row.querySelector(
        ".messageEditButton, .messageCancelButton",
      )!;
      const trigger = button.getBoundingClientRect();
      const save = row.querySelector(".messageEditActions");
      return {
        opacity: save ? Number(getComputedStyle(save).opacity) : 0,
        saveY: save?.getBoundingClientRect().y,
        top: rect.top,
        height: rect.height,
        bottom: rect.bottom,
        trigger: { x: trigger.x, y: trigger.y },
        dock: dock.getBoundingClientRect().top,
        rail: rail.getBoundingClientRect().top,
        railScroll: rail.scrollTop,
        scroll: pane.scrollTop,
      };
    }
    const initial = sample();
    row
      .querySelector<HTMLButtonElement>(
        action === "open" ? ".messageEditButton" : ".messageCancelButton",
      )!
      .click();
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );
    const frames = [];
    // Read after the editor has reconciled its layout for each painted size.
    const observer = new ResizeObserver(() => frames.push(sample()));
    observer.observe(row);
    for (let i = 0; i < 20; i++)
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
    observer.disconnect();
    frames.push(sample());
    return { initial, frames };
  }, action);
}
