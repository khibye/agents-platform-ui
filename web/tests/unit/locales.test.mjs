import assert from "node:assert/strict";
import test from "node:test";
import {
  forLocale,
  directionOf,
  formatsFor,
  resources,
} from "../../src/i18n/language.ts";

function paths(object, prefix = "") {
  return Object.entries(object)
    .flatMap(([k, v]) =>
      typeof v === "string" ? [prefix + k] : paths(v, prefix + k + "."),
    )
    .sort();
}
test("English and Hebrew provide the same semantic resources", () => {
  const normalize = (a) =>
    [
      ...new Set(paths(a).map((k) => k.replace(/_(one|two|many|other)$/, ""))),
    ].sort();
  assert.deepEqual(normalize(resources.en), normalize(resources.he));
});
test("locale changes preserve interpolated mixed-script user content", () => {
  const title = "דו״ח Project A";
  assert.equal(
    forLocale("he")("chat:thread.optionsFor", { title }),
    "אפשרויות צ'אט · " + title,
  );
  assert.equal(
    forLocale("en")("chat:thread.optionsFor", { title }),
    "Chat options · " + title,
  );
  assert.equal(directionOf("he"), "rtl");
  assert.equal(formatsFor("en").formatPercent(0.98), "98%");
});
test("each language selects its own plural categories", () => {
  assert.equal(
    forLocale("he")("chat:queue.count", { count: 2 }),
    "שתי הודעות בתור",
  );
  assert.equal(
    forLocale("en")("chat:queue.count", { count: 2 }),
    "2 queued messages",
  );
  assert.equal(
    forLocale("en")("chat:queue.count", { count: 1 }),
    "1 queued message",
  );
});

test("interface labels consistently call saved threads chats in both languages", () => {
  function values(value) {
    return typeof value === "string"
      ? [value]
      : Object.values(value).flatMap(values);
  }
  assert.deepEqual(
    values(resources.en).filter((value) => /\bconversations?\b/i.test(value)),
    [],
  );
  assert.deepEqual(
    values(resources.he).filter((value) => /שיחה|שיחות/.test(value)),
    [],
  );
  assert.equal(forLocale("en")("chat:thread.new"), "New chat");
  assert.equal(forLocale("he")("chat:thread.new"), "צ'אט חדש");
  assert.equal(forLocale("he")("chat:management.restoreDone"), "הצ'אט שוחזר");
});

test("production interface copy uses semantic keys present in every language", async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const root = new URL("../../src/", import.meta.url);
  const files = await readdir(root, { recursive: true });
  for (const file of files.filter(
    (name) => /\.(?:jsx?|tsx?)$/.test(name) && !name.startsWith("i18n/"),
  )) {
    const content = await readFile(new URL(file, root), "utf8");
    for (const match of content.matchAll(
      /['"]((common|workspace|chat|errors):[A-Za-z][\w.]*)['"]/g,
    )) {
      for (const language of ["en", "he"]) {
        const [ns, path] = match[1].split(":");
        const object = path
          .split(".")
          .reduce((o, k) => o?.[k], resources[language][ns]);
        assert.ok(
          typeof object === "string" ||
            forLocale(language)(match[1], { count: 2 }) !== path,
          `${file}: ${language} missing ${match[1]}`,
        );
      }
    }
  }
});
