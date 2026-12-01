import type { Locator } from "@playwright/test";

export function sampleRows(list: Locator, duration = 450) {
  return list.evaluate((container, period) => {
    const source = container.querySelector('[data-queue-id="message-0"]')!;
    const neighbor = container.querySelector('[data-queue-id="message-1"]')!;
    const frames: { source: number; neighbor: number }[] = [];
    const start = performance.now();
    return new Promise<typeof frames>((resolve) => {
      function sample() {
        frames.push({
          source: source.getBoundingClientRect().top,
          neighbor: neighbor.getBoundingClientRect().top,
        });
        if (performance.now() - start >= period) resolve(frames);
        else requestAnimationFrame(sample);
      }
      sample();
    });
  }, duration);
}
