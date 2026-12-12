import { approvedPreviewPath } from "../../paths";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Page } from "@playwright/test";

const id = "bookstore-long-history";
const turns = Array.from({ length: 42 }, (_, index) => {
  const number = index + 1;
  const prompt = number % 2 ? `Bookstore request ${number}` : `בקשה ${number}`;
  const content = `Result for request ${number}. Piranesi is in the Central branch catalog.`;
  return [
    { id: `question-${number}`, role: "user", content: prompt },
    {
      id: `answer-${number}`,
      role: "assistant",
      content,
      result: {
        sections: [{ order: 1, content, evidences: [] }],
        unresolved: [],
      },
    },
  ];
}).flat();

const conversation = {
  id,
  agent_id: "bookstore",
  title: "Central branch inventory ".repeat(12).trim(),
  archived: false,
  bookmarks: [],
  metadataRevision: 0,
  last_message_at: 1764162000000,
  messages: turns,
  queue: [],
  queue_revision: 0,
  cursor: 0,
  run: null,
};

/** A stable production-shaped response. The browser still takes the full sign-in and render path. */
export async function openLongConversation(page: Page) {
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (r) => r.fulfill({ json: { threads: [conversation] } }),
  );
  await page.route(`**/v1/threads/${id}`, (r) =>
    r.fulfill({ json: conversation }),
  );
  await page.route("**/v1/preferences", (r) =>
    r.fulfill({ json: { language: "en", appearance: "light", revision: 0 } }),
  );
  await page.goto(`/#chat/${id}`);
}

export async function openReferenceThread(page: Page) {
  const reference = {
    id: conversation.id,
    title: conversation.title,
    kind: "chat",
    state: "idle",
    queue: [],
    qty: 1,
    turns: conversation.messages.map((message) =>
      message.role === "user"
        ? { user: message.content }
        : { answer: message.content },
    ),
  };
  await page.addInitScript((chat) => {
    localStorage.setItem("relay-studio-history", JSON.stringify([chat]));
    localStorage.setItem("relay-studio-current", JSON.stringify(chat.id));
  }, reference);
  const url = pathToFileURL(approvedPreviewPath("index.html"));
  url.hash = "chat/" + id;
  await page.goto(url.href);
}
