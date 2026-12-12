import test from "node:test";
import assert from "node:assert/strict";
import {
  initialLayout,
  readLayout,
  resizeLayout,
  toggleSection,
} from "../../../../src/conversation/history/sections/state/policy.js";

test("layout recovers malformed values and preserves account-owned valid settings", () => {
  assert.deepEqual(readLayout("{bad"), initialLayout());
  assert.deepEqual(
    readLayout(JSON.stringify({ weights: [0, -1, 3], collapsed: [] })),
    initialLayout(),
  );
  const layout = { weights: [2, 3, 1], collapsed: [true, false, true] };
  assert.deepEqual(readLayout(JSON.stringify(layout)), layout);
});
test("resizing changes only neighboring sections and keeps minimum usable space", () => {
  const before = initialLayout();
  const after = resizeLayout(before, 0, 500, [100, 200, 32]);
  assert.equal(after.weights[2], before.weights[2]);
  assert.equal(
    Math.round(after.weights[0] + after.weights[1]),
    Math.round(before.weights[0] + before.weights[1]),
  );
  assert.ok(after.weights[1] > 0);
  assert.deepEqual(before, initialLayout());
  assert.deepEqual(
    resizeLayout(toggleSection(before, 0), 0, 20, [32, 200]),
    toggleSection(before, 0),
  );
});
test("collapse retains the height allocation for reopening", () => {
  const layout = initialLayout();
  const collapsed = toggleSection(layout, 1);
  assert.deepEqual(collapsed.weights, layout.weights);
  assert.equal(collapsed.collapsed[1], true);
  assert.deepEqual(toggleSection(collapsed, 1), layout);
});
