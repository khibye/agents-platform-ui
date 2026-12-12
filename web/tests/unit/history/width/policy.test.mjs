import test from 'node:test';
import assert from 'node:assert/strict';
import { clampWidth, widthDelta } from '../../../../src/shell/layout/content/history/policy.js';
test('History width respects content and compact viewport limits', () => {
  assert.equal(clampWidth(999, 1280), 480);
  assert.equal(clampWidth(100, 1280), 220);
  assert.ok(clampWidth(480, 390) <= 390 * .84);
});
test('physical horizontal movement follows the inline direction', () => {
  assert.equal(widthDelta(40, 'ltr'), 40);
  assert.equal(widthDelta(40, 'rtl'), -40);
});
