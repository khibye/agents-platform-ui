import { expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { repositoryPath } from "../../../../paths";

const titles = {
  en: "A detailed research chat about availability, references, purchasing and follow-up notes for the organizational review",
  he: "שיחת מחקר מפורטת על זמינות ספרים, מקורות מידע, רכישה והערות להמשך הבדיקה הארגונית",
};

export const cases = (["en", "he"] as const).flatMap((language) =>
  ["light", "dark"].flatMap((appearance) =>
    [false, true].map((touch) => ({
      language,
      appearance,
      touch,
      name: `${language}-${appearance}-${touch ? "touch" : "desktop"}`,
      options: {
        viewport: { width: touch ? 390 : 1280, height: 844 },
        hasTouch: touch,
      },
    })),
  ),
);

export async function capture(page: Page, name: string) {
  mkdirSync(repositoryPath(".artifacts/history-presentation"), {
    recursive: true,
  });
  await page.screenshot({
    path: repositoryPath(`.artifacts/history-presentation/${name}.png`),
  });
}

export async function nestedHistory(
  page: Page,
  language: keyof typeof titles,
  appearance: string,
  now = Date.now(),
) {
  const folders = Array.from({ length: 4 }, (_, i) => ({
    id: "level-" + i,
    name: (language === "he" ? "תיקייה " : "Folder ") + (i + 1),
    parent_id: i ? "level-" + (i - 1) : null,
    revision: 0,
  }));
  const title = titles[language];
  const base = {
    title,
    agent_id: "bookstore",
    archived: false,
    bookmarks: [],
    messages: [],
    queue: [],
    queue_revision: 0,
    cursor: 0,
    revision: 0,
  };
  const folderMessageTime = now - 15000;
  const regularMessageTime = now - 34 * 86400000;
  const chats = [
    {
      ...base,
      id: "nested-row",
      folder_id: "level-3",
      last_message_at: now - 1000,
      last_user_message_at: folderMessageTime,
    },
    {
      ...base,
      id: "regular-row",
      folder_id: null,
      last_message_at: now - 1000,
      estimated_user_message_at: regularMessageTime,
    },
  ];
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({ json: { language, appearance, revision: 0 } }),
  );
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads: chats, folders } }),
  );
  await page.route("**/v1/threads/nested-row", (route) =>
    route.fulfill({ json: chats[0] }),
  );
  await page.goto("/#/chat/nested-row");
  await page.locator(".writingDesk textarea").waitFor({ state: "visible" });
  const toggle = page.locator(".historyToggle");
  if ((await toggle.getAttribute("aria-expanded")) === "false")
    await toggle.tap();
  await expect(
    page.locator('.folderToggle[data-folder-id="level-0"]'),
  ).toBeVisible();
  return { title, folderMessageTime, regularMessageTime };
}
