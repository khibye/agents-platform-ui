import { writeFile } from "node:fs/promises";
import { expect, type TestInfo } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

export async function compareToPreview(
  reference: Buffer,
  candidate: Buffer,
  info: TestInfo,
) {
  const expectedImage = PNG.sync.read(reference);
  const actualImage = PNG.sync.read(candidate);
  const { width, height } = expectedImage;
  expect([actualImage.width, actualImage.height]).toEqual([width, height]);
  const diff = new PNG({ width, height });
  const changed = pixelmatch(
    expectedImage.data,
    actualImage.data,
    diff.data,
    width,
    height,
    { threshold: 0.1 },
  );
  // Same fonts, browser, viewport, fixture and clock-independent content.
  // Permit fractional glyph rasterization without concealing displaced controls.
  const tolerance = 0.0001;
  if (changed / (width * height) > tolerance) {
    for (const [name, bytes] of Object.entries({
      "approved-preview": reference,
      "production-app": candidate,
      "pixel-difference": PNG.sync.write(diff),
    })) {
      const path = info.outputPath(name + ".png");
      await writeFile(path, bytes);
      await info.attach(name, { path, contentType: "image/png" });
    }
  }
  expect(
    changed / (width * height),
    "fraction of differing pixels",
  ).toBeLessThanOrEqual(tolerance);
}
