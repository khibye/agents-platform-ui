import { strict as assert } from "node:assert";
import test from "node:test";
import { TitleSearch } from "../../../src/ui/titles/search/title-search.ts";

test("both history views ignore outer spaces, case and Unicode normalization differences", () => {
  const query = new TitleSearch("  CAFE\u0301 בקרת  ", "en");
  assert.equal(query.matches("Café בקרת מלאי"), true);
  assert.equal(query.matches("Cafe inventory"), false);
  const empty = new TitleSearch("   ", "he");
  assert.equal(empty.active, false);
  assert.equal(empty.matches("כל השיחות"), true);
});
