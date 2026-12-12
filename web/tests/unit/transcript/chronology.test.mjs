import assert from "node:assert/strict";
import test from "node:test";
import { calendarDay, calendarRelation, messageDayStarts } from "../../../src/conversation/transcript/model/chronology.ts";

test("day separators follow the local calendar and skip undated history", () => {
  const monday = new Date(2026, 11, 14, 8).getTime();
  const tuesday = new Date(2026, 11, 15, 23, 58).getTime();
  const wednesday = new Date(2026, 11, 16, 0, 2).getTime();
  const rows = [null, monday, tuesday, null, tuesday, wednesday, null].map((sentAt) => ({
    message: sentAt == null ? undefined : { sentAt },
  }));
  assert.deepEqual(messageDayStarts(rows), [null, monday, tuesday, null, null, wednesday, null]);
  assert.equal(calendarRelation(new Date(wednesday), new Date(wednesday)), "today");
  assert.equal(calendarRelation(new Date(tuesday), new Date(wednesday)), "yesterday");
  assert.equal(calendarRelation(new Date(monday), new Date(wednesday)), null);
  assert.equal(calendarDay(new Date(wednesday)), "2026-12-16");
});
