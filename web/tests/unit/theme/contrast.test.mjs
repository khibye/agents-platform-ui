import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const palette = new URL("../../../src/ui/theme/tokens/", import.meta.url);

// Backgrounds sampled from the fully painted gradient behind each small label.
const samples = [
  ["workspace/shell", "location-ink", "f4e9e3"],
  ["conversation/history", "archive-link-ink", "ede2e3"],
  ["foundation/global", "text-muted", "fcf8f7"],
  ["conversation/composer", "editor-hint", "fcf8f7"],
];

function luminance(hex) {
  const channels = hex.match(/../g).map((pair) => parseInt(pair, 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

for (const [group, role, background] of samples) {
  test(role + " meets normal-text contrast on its painted surface", () => {
    const css = readFileSync(new URL(group + "/light.css", palette), "utf8");
    const color = css.match(
      new RegExp("--" + role + ":\\s*#([\\da-f]{6});", "i"),
    );
    assert.ok(color, role);
    const ratio = (luminance(background) + 0.05) / (luminance(color[1]) + 0.05);
    assert.ok(ratio >= 4.5, role + " contrast is " + ratio.toFixed(2));
  });
}

for (const theme of ["light", "dark"]) {
  test(`Preferences sign-out remains legible in ${theme} appearance`, () => {
    const css = readFileSync(
      new URL(`foundation/global/${theme}.css`, palette),
      "utf8",
    );
    const tone = (role) =>
      luminance(css.match(new RegExp(`--${role}: #([a-f0-9]{6});`, "i"))[1]);
    for (const surface of ["surface-panel", "surface-hover"]) {
      const [low, high] = [tone("text-primary"), tone(surface)].sort(
        (a, b) => a - b,
      );
      assert.ok((high + 0.05) / (low + 0.05) >= 4.5);
    }
  });
}

for (const [theme, background] of [
  ["dark", "4a3e48"],
  ["light", "f3e7df"],
]) {
  test(`History icons retain non-text contrast in ${theme} appearance`, () => {
    const css = readFileSync(
      new URL(`conversation/history/${theme}.css`, palette),
      "utf8",
    );
    const color = css.match(/--history-icon:\s*#([\da-f]{6});/i);
    assert.ok(color, "Each appearance defines an explicit history icon color");
    const values = [luminance(color[1]), luminance(background)].sort(
      (a, b) => a - b,
    );
    assert.ok((values[1] + 0.05) / (values[0] + 0.05) >= 3);
  });
}

for (const [theme, surfaces] of [
  ["light", ["f3e7df", "ded1dc", "e3d9e7"]],
  ["dark", ["4a3e48", "30282f", "4a3e48"]],
]) {
  test(`History completion check clears the icon contrast threshold in ${theme}`, () => {
    const css = readFileSync(
      new URL(`conversation/history/${theme}.css`, palette),
      "utf8",
    );
    const ink = css.match(/--history-completed-ink:\s*#([\da-f]{6});/i)[1];
    for (const surface of surfaces) {
      const [low, high] = [ink, surface].map(luminance).sort((a, b) => a - b);
      assert.ok((high + 0.05) / (low + 0.05) >= 3);
    }
  });
}

for (const [theme, surfaces] of [
  ["light", ["fffcf8", "f4edef", "fffaf7", "ede2e3", "f3e7df"]],
  ["dark", ["242127", "30282f", "3a3038", "493c46", "4a3e48"]],
]) {
  test(`keyboard focus uses an explicit plum ring with non-text contrast in ${theme}`, () => {
    const css = readFileSync(
      new URL(`foundation/base/${theme}.css`, palette),
      "utf8",
    );
    const color = css.match(/--focus-ring:\s*#([\da-f]{6});/i);
    assert.ok(color, "Each appearance owns its keyboard focus color");
    const [red, green, blue] = color[1]
      .match(/../g)
      .map((channel) => parseInt(channel, 16));
    assert.ok(
      red > green && blue > green,
      "Focus is plum rather than sage green",
    );
    for (const surface of surfaces) {
      const values = [luminance(color[1]), luminance(surface)].sort(
        (a, b) => a - b,
      );
      const contrast = (values[1] + 0.05) / (values[0] + 0.05);
      assert.ok(
        contrast >= 3,
        `Focus contrast on #${surface} is ${contrast.toFixed(2)}`,
      );
    }
  });
}
