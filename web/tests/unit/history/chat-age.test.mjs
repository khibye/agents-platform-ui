import assert from "node:assert/strict";
import test from "node:test";
import { chatAge } from "../../../src/conversation/history/rows/age/elapsed.js";

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;
const now = Date.UTC(2026, 11, 12);

test("chat age uses one compact unit and separates minutes from months", () => {
  for (const [elapsed, expected] of [
    [0, "0m"],
    [15 * second, "0m"],
    [minute - 1, "0m"],
    [minute, "1m"],
    [3 * hour, "3h"],
    [2 * day, "2d"],
    [7 * day, "1w"],
    [30 * day - 1, "4w"],
    [30 * day, "1mo"],
    [365 * day - 1, "11mo"],
    [4 * 365 * day, "4y"],
  ]) {
    assert.equal(chatAge(now - elapsed, now), expected);
  }
});

test("unknown chat timestamps stay blank and future timestamps start at zero", () => {
  assert.equal(chatAge(0, now), "");
  assert.equal(chatAge(undefined, now), "");
  assert.equal(chatAge(now + minute, now), "0m");
});
