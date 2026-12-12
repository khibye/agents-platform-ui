import test from "node:test";
import assert from "node:assert/strict";
import { hintTarget } from "../../../src/ui/hints/interaction/target.js";
import { computePosition } from "@floating-ui/dom";
import { hintPlacement } from "../../../src/ui/hints/placement.js";

test("an open contextual menu suppresses its trigger hint", () => {
  const button = {
    dataset: { hint: "More", state: "open" },
    matches: (selector) => selector === '[data-state="open"]',
    querySelector: () => null,
  };
  assert.equal(hintTarget({ closest: () => button }), null);
});

for (const dir of ["ltr", "rtl"]) {
  for (const width of [1280, 390]) {
    test(`History title hints clear the full row in ${dir} at ${width}px`, async () => {
      const row = {
        x: dir === "ltr" ? 112 : width - 312,
        y: 300,
        width: 200,
        height: 44,
      };
      const button = {
        dataset: {},
        matches: (selector) => selector === ".thread",
        closest: (selector) => (selector === ".historyItem" ? row : null),
      };
      const { anchor, options } = hintPlacement({ button, full: true }, dir);
      assert.equal(anchor, row);
      const panel = { x: 0, y: 0, width: 308, height: 86 };
      const { x, y } = await computePosition(anchor, panel, {
        ...options,
        platform: {
          getElementRects: ({ reference, floating }) => ({
            reference,
            floating,
          }),
          getClippingRect: () => ({ x: 0, y: 0, width, height: 844 }),
          isRTL: () => dir === "rtl",
          isElement: Boolean,
          getOffsetParent: () => null,
          convertOffsetParentRelativeRectToViewportRelativeRect: ({ rect }) =>
            rect,
        },
      });
      if (width === 390) {
        assert.ok(y >= row.y + row.height + 8 || y + panel.height <= row.y - 8);
        assert.ok(x >= 0 && x + panel.width <= width);
      } else {
        assert.equal(
          dir === "ltr" ? x - row.x - row.width : row.x - x - panel.width,
          8,
        );
      }
    });
  }
}
