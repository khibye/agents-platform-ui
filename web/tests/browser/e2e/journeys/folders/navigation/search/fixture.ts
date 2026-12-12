import type { Page } from "@playwright/test";

function chat(id: string, title: string, age: number, folder_id: string | null = null) {
  return {
    id, title, folder_id, agent_id: "bookstore", archived: false, bookmarks: [],
    last_message_at: 1764162000000 - age, messages: [], queue: [],
    queue_revision: 0, cursor: 0, run: null,
  };
}

export async function mockSearchHistory(page: Page, language: "en" | "he" = "en") {
  const folders = [
    ...Array.from({ length: 34 }, (_, index) => (
      { id: `folder-${index}`, name: `Shelf ${index}`, parent_id: null, revision: 0 }
    )),
    { id: "west", name: "West branch", parent_id: null, revision: 0 },
    { id: "warehouse", name: "Warehouse", parent_id: "west", revision: 0 },
  ];
  const threads = [
    { ...chat("busy", "Working chat", 0), run: { id: "run-active", status: "running", version: 1 } },
    ...Array.from({ length: 42 }, (_, index) => chat(`chat-${index}`, `Chat ${index}`, index + 1)),
    chat("older", "Original unfiled chat", 80),
    chat("newest-west", "Newest warehouse chat", 0, "warehouse"),
    chat("older-west", "Older warehouse chat", 2, "warehouse"),
  ];
  await page.route("**/v1/preferences", route =>
    route.fulfill({ json: { language, appearance: "dark", revision: 0 } }),
  );
  await page.route(url => url.pathname === "/v1/threads", route =>
    route.fulfill({ json: { threads, folders } }),
  );
  await page.route(/\/v1\/threads\/(?:older|newest-west)$/, route =>
    route.fulfill({ json: threads.find(thread => route.request().url().endsWith("/" + thread.id)) }),
  );
}
