import test from "node:test";
import assert from "node:assert/strict";
import { allocateSections } from "../../../../src/conversation/history/sections/sizing/allocate.js";
import {
  resizeLayout,
  initialLayout,
} from "../../../../src/conversation/history/sections/state/policy.js";

test("short lists receive only their content height and long lists receive remaining space", () => {
  const layout = { weights: [32, 48, 20], collapsed: [false, false, false] };
  const heights = allocateSections(layout, 600, [100, 1000, 60]);
  assert.deepEqual(heights, [100, 440, 60]);
  assert.deepEqual(allocateSections(layout, 600, [100, 90, 60]), [100, 90, 60]);
});
test("collapsed regions keep only their headers without oscillating allocations", () => {
  assert.deepEqual(
    allocateSections(
      { ...initialLayout(), collapsed: [true, true, true] },
      600,
      [100, 1000, 60],
    ),
    [32, 32, 32],
  );
});
test("resizing a short folder region cannot create blank space past its content", () => {
  const layout = initialLayout();
  const next = resizeLayout(layout, 0, 500, [100, 300, 32], [100, 1000, 100]);
  assert.deepEqual(next.weights, layout.weights);
});

test("dragging away from a content cap tracks the pointer and leaves the third region in place", () => {
  const layout = { ...initialLayout(), collapsed: [false, false, false] };
  const capacities = [100, 1000, 1000];
  const before = allocateSections(layout, 600, capacities);
  const resized = resizeLayout(layout, 0, -20, before, capacities);
  const after = allocateSections(resized, 600, capacities);
  const expected = [before[0] - 20, before[1] + 20, before[2]];
  after.forEach((height, index) => assert.ok(Math.abs(height - expected[index]) < 0.01));
});
