import assert from "node:assert/strict";
import test from "node:test";
import { turnIndex } from "../../../src/chat/navigation/rail/turn-index.ts";
import {
  nextMarker,
  previewTop,
} from "../../../src/chat/navigation/rail/geometry.ts";

test("index uses durable prompt IDs and keeps unresolved details outside the preview", () => {
  const items = turnIndex(
    [
      { key: "q1", user: "Check the catalog" },
      { key: "a1", answer: "Four titles" },
      { key: "q2", user: "Email me the list" },
      { key: "a2", result: { unresolved: [{ point: "Email access" }] } },
    ],
    "Different system",
  );
  assert.deepEqual(items, [
    { key: "q1", prompt: "Check the catalog", reply: "Four titles" },
    { key: "q2", prompt: "Email me the list", reply: "Different system" },
  ]);
});

test("marker navigation clamps at ends without intercepting unrelated keys", () => {
  assert.equal(nextMarker("End", 5, 20), 19);
  assert.equal(nextMarker("Home", 5, 20), 0);
  assert.equal(nextMarker("ArrowDown", 19, 20), 19);
  assert.equal(nextMarker("ArrowUp", 0, 20), 0);
  assert.equal(nextMarker("Enter", 5, 20), null);
});

test("preview tracks marker and stays six pixels inside transcript", () => {
  const bounds = { top: 100, bottom: 500 };
  assert.equal(previewTop(bounds, 110, 100), 106);
  assert.equal(previewTop(bounds, 300, 100), 250);
  assert.equal(previewTop(bounds, 495, 100), 394);
});

import { interpolatedHeight } from "../../../src/chat/composer/sizing/transition.ts";
import { scrollMetrics } from "../../../src/chat/scroll/metrics.ts";

test("composer height eases continuously and respects reduced motion", () => {
  assert.equal(interpolatedHeight(80, 220, 0, false).height, 80);
  const halfway = interpolatedHeight(80, 220, 95, false);
  assert(halfway.height > 80 && halfway.height < 220 && !halfway.complete);
  assert.deepEqual(interpolatedHeight(80, 220, 190, false), {
    height: 220,
    complete: true,
  });
  assert.deepEqual(interpolatedHeight(80, 220, 0, true), {
    height: 220,
    complete: true,
  });
});

test("scroll metrics clamp elastic overscroll at both boundaries", () => {
  assert.deepEqual(
    scrollMetrics({ clientHeight: 100, scrollHeight: 100, scrollTop: -1 }),
    { fraction: 1, position: 0, remaining: 0 },
  );
  assert.deepEqual(
    scrollMetrics({ clientHeight: 100, scrollHeight: 200, scrollTop: 140 }),
    { fraction: 0.5, position: 1, remaining: 0 },
  );
});
