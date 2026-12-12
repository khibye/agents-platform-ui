import type { Page } from "@playwright/test";

export async function emptyHistory(
  page: Page,
  language = "en",
  folders = true,
) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: {
        language,
        appearance: language === "he" ? "dark" : "light",
        revision: 0,
      },
    }),
  );
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) =>
      route.fulfill({
        json: {
          threads: [],
          folders: folders
            ? [
                {
                  id: "reading",
                  name: "Reading group",
                  parent_id: null,
                  revision: 0,
                },
              ]
            : [],
        },
      }),
  );
}
