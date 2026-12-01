import type { Locator } from "@playwright/test";
import { PNG } from "pngjs";

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export async function paintedContrast(button: Locator) {
  const ink = await button.evaluate((el) => getComputedStyle(el).color);
  const foreground = luminance(ink.match(/\d+/g)!.slice(0, 3).map(Number));
  const image = PNG.sync.read(await button.screenshot());
  return Math.min(
    ...[0.24, 0.5, 0.76].map((fraction) => {
      const x = Math.floor(image.width * fraction);
      const y = Math.floor(image.height * 0.18);
      const offset = (image.width * y + x) * 4;
      const background = luminance([
        ...image.data.subarray(offset, offset + 3),
      ]);
      return (
        (Math.max(foreground, background) + 0.05) /
        (Math.min(foreground, background) + 0.05)
      );
    }),
  );
}
