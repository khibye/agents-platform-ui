import test from "node:test";
import assert from "node:assert/strict";
import { FolderIndex } from "../../../../src/conversation/history/folders/model/folder-index.js";

const folders = [
  { id: "y", name: "Work", parentId: null },
  { id: "z", name: "Plans", parentId: "y" },
  { id: "a", name: "Archive", parentId: null },
];
const chats = [
  { id: "first", title: "Weekly", folderId: "z" },
  { id: "second", title: "Plan", folderId: "z" },
  { id: "third", title: "Project" },
  { id: "old", title: "Project archive", archived: true },
];
test("organizes folders by name, retains activity order, and exposes the selected path", () => {
  const index = new FolderIndex(folders, chats, "en");
  assert.deepEqual(
    index.children(null).map((x) => x.id),
    ["a", "y"],
  );
  assert.deepEqual(
    index.conversations("z").map((x) => x.id),
    ["first", "second"],
  );
  assert.deepEqual(
    index.conversations(null).map((x) => x.id),
    ["third"],
  );
  assert.deepEqual(index.ancestors("z"), ["z", "y"]);
});
test("shows chats whose folder is missing at the root while fetching updated folders", () => {
  assert.equal(new FolderIndex([], chats, "en").conversations(null).length, 3);
});

test("folder search selection opens the first direct chat, then falls back to descendants", () => {
  const direct = { id: "direct", title: "Direct", folderId: "y" };
  assert.equal(new FolderIndex(folders, [direct, ...chats], "en").firstChat("y"), direct);
  const index = new FolderIndex(folders, chats, "en");
  assert.equal(index.firstChat("y")?.id, "first");
  assert.equal(index.firstChat("a"), undefined);
});

test("folder-name search retains its descendants and ancestor path", () => {
  const index = new FolderIndex(folders, chats, "en");
  const result = index.search({
    matches: (name) => name.toLowerCase().includes("work"),
  });
  assert.deepEqual(
    result.index.children(null).map((x) => x.id),
    ["y"],
  );
  assert.deepEqual(
    result.index.children("y").map((x) => x.id),
    ["z"],
  );
  assert.deepEqual(
    result.index.conversations("z").map((x) => x.id),
    ["first", "second"],
  );
  assert.deepEqual([...result.expanded].sort(), ["y", "z"]);
  assert.equal(index.children(null).length, 2);
});

test("chat-title search preserves hierarchy and excludes unrelated and archived chats", () => {
  const result = new FolderIndex(folders, chats, "en").search({
    matches: (name) => name.includes("Weekly"),
  });
  assert.deepEqual(
    result.index.children(null).map((x) => x.id),
    ["y"],
  );
  assert.deepEqual(
    result.index.children("y").map((x) => x.id),
    ["z"],
  );
  assert.deepEqual(
    result.index.conversations("z").map((x) => x.id),
    ["first"],
  );
  const absent = new FolderIndex(folders, chats, "en").search({
    matches: (name) => name.includes("Project archive"),
  });
  assert.equal(absent.index.children(null).length, 0);
  assert.equal(absent.index.conversations(null).length, 0);
});

test("nested folder matches keep ancestors and unfiled title matches remain at root", () => {
  const result = new FolderIndex(folders, chats, "he").search({
    matches: (name) => name === "Plans" || name === "Project",
  });
  assert.deepEqual(
    result.index.children(null).map((x) => x.id),
    ["y"],
  );
  assert.deepEqual(
    result.index.children("y").map((x) => x.id),
    ["z"],
  );
  assert.deepEqual(
    result.index.conversations(null).map((x) => x.id),
    ["third"],
  );
});
