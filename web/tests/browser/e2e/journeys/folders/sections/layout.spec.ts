import { checkHistoryBounds } from "../history-bounds";
import type { Locator } from "@playwright/test";
import { expect, test } from "../../../../../coverage/fixture";

async function contained(sidebar: Locator) {
  const contained = await sidebar
    .locator(".historySection")
    .evaluateAll((sections) =>
      sections.every((section, index) => {
        const body = section.querySelector(
          ".historySectionBody",
        ) as HTMLElement;
        const heading = section
          .querySelector(".historySectionHeading")!
          .getBoundingClientRect();
        const next = sections[index + 1]?.getBoundingClientRect();
        const bounds = body.getBoundingClientRect();
        const hit = document.elementFromPoint(
          heading.x + heading.width / 2,
          heading.y + heading.height / 2,
        );
        return (
          Boolean(hit?.closest(".historySectionHeading")) &&
          (body.hidden || !next || bounds.bottom <= next.top)
        );
      }),
    );
  expect(contained).toBe(true);
}

for (const language of ["en", "he"])
  for (const compact of [false, true]) {
    test(`History sections resize, collapse, persist and contain rows (${language}, ${compact ? "compact" : "desktop"})`, async ({
      page,
    }) => {
      await page.setViewportSize(
        compact ? { width: 390, height: 650 } : { width: 1280, height: 800 },
      );
      await page.route("**/v1/preferences", (route) =>
        route.fulfill({ json: { language, appearance: "light", revision: 0 } }),
      );
      const folders = Array.from({ length: 30 }, (_, index) => ({
        id: `folder-${index}`,
        name: `Folder ${index}`,
        parent_id: null,
        revision: 0,
      }));
      const threads = Array.from({ length: 50 }, (_, index) => ({
        id: `section-${index}`,
        title: `Chat ${index}`,
        agent_id: "bookstore",
        archived: index >= 30,
        bookmarks: [],
        last_message_at: 1764162000000 + index,
        metadataRevision: 0,
        messages: [],
        queue: [],
        queue_revision: 0,
        cursor: 0,
        run: null,
      }));
      await page.route(
        (url) => url.pathname === "/v1/threads",
        (route) => route.fulfill({ json: { threads, folders } }),
      );
      await page.goto("/#/conversations");
      const sidebar = page.locator("aside.sidebar");
      const sections = sidebar.locator(".historySection");
      const folderHeading = sections.nth(0).locator(".historySectionHeading");
      const archiveHeading = sections.nth(2).locator(".historySectionHeading");
      await expect(folderHeading).toBeVisible();
      await archiveHeading.click();
      await sidebar
        .locator(".historySections")
        .evaluate((element) =>
          Promise.all(
            element
              .getAnimations()
              .map((animation) => animation.finished.catch(() => {})),
          ),
        );
      await contained(sidebar);
      await expect(archiveHeading).toHaveAttribute("aria-expanded", "true");
      for (const body of await sidebar.locator(".historySectionBody").all()) {
        const bounds = await body.evaluate((element) => ({
          h: element.clientHeight,
          scroll: element.scrollHeight,
          overflow: getComputedStyle(element).overflowY,
        }));
        expect(bounds.h).toBeGreaterThan(0);
        expect(bounds.scroll).toBeGreaterThan(bounds.h);
        expect(bounds.overflow).toBe("scroll");
        await body.evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        });
      }
      const separators = sidebar.getByRole("separator");
      const before = await sections.nth(0).boundingBox();
      const handle = await separators.first().boundingBox();
      await page.mouse.move(
        handle!.x + handle!.width / 2,
        handle!.y + handle!.height / 2,
      );
      await page.mouse.down();
      for (const delta of [8, 18, 30, 45]) {
        await page.mouse.move(
          handle!.x + handle!.width / 2,
          handle!.y + handle!.height / 2 + delta,
        );
        await contained(sidebar);
      }
      await page.mouse.up();
      expect((await sections.nth(0).boundingBox())!.height).toBeGreaterThan(
        before!.height + 20,
      );
      await separators.first().focus();
      const resized = (await sections.nth(0).boundingBox())!.height;
      await page.keyboard.press("ArrowUp");
      await contained(sidebar);
      expect((await sections.nth(0).boundingBox())!.height).toBeLessThan(
        resized - 5,
      );
      for (let index = 0; index < 2; index++) {
        const body = await sections
          .nth(index)
          .locator(".historySectionBody")
          .boundingBox();
        const next = await sections
          .nth(index + 1)
          .locator(".historySectionHeading")
          .boundingBox();
        expect(body!.y + body!.height).toBeLessThanOrEqual(next!.y);
        const hit = await page.evaluate(
          ({ x, y }) =>
            document
              .elementFromPoint(x, y)
              ?.closest(".historySectionHeading") !== null,
          { x: next!.x + next!.width / 2, y: next!.y + next!.height / 2 },
        );
        expect(hit).toBe(true);
      }
      await folderHeading.click();
      await contained(sidebar);
      await expect(folderHeading).toHaveAttribute("aria-expanded", "false");
      const label = language === "en" ? "Search" : "חיפוש";
      await sidebar.getByRole("button", { name: label, exact: true }).click();
      const search = sidebar.getByRole("textbox", { name: label, exact: true });
      await search.fill("Folder 1");
      await expect(folderHeading).toHaveAttribute("aria-expanded", "true");
      await expect(
        sidebar.getByRole("button", { name: "Folder 1", exact: true }),
      ).toBeVisible();
      await search.press("Escape");
      await expect(folderHeading).toHaveAttribute("aria-expanded", "false");
      await page.reload();
      await expect(folderHeading).toHaveAttribute("aria-expanded", "false");
      await expect(archiveHeading).toHaveAttribute("aria-expanded", "true");
      await checkHistoryBounds(sidebar);
    });
  }
