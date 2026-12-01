import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const palette = new URL("../../../src/ui/theme/tokens/", import.meta.url);

// Backgrounds sampled from the fully painted gradient behind each small label.
const samples = [
  ["workspace/shell", "location-ink", "f4e9e3"],
  ["conversation/history", "archive-link-ink", "ede2e3"],
  ["conversation/history", "account-description", "e7dde5"],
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

for (const [theme, background] of [
  ["dark", "423c48"],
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
