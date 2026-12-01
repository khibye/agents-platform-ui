import type { Page } from "@playwright/test";
import { expect, test } from "../../../../coverage/fixture";
import {
  openLongConversation,
  openReferenceThread,
} from "../../support/long-thread";
import { addFolderControl, reservePagesRail } from "../comparison/approved-shell";
import { compareToPreview } from "../comparison/compare";
import { screenshotOptions, sizes } from "../reference/states";

async function waitForMessages(page: Page) {
  await expect(page.locator(".question")).toHaveCount(42);
  await expect(page.locator("textarea")).toBeFocused();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.mouse.move(0, 0);
}

test("populated conversation, turn preview, overflow menu and delete confirmation match the approved design", async ({
  page,
  browser,
}, info) => {
  const reference = await browser.newPage({
    viewport: sizes.desktop,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  try {
    await Promise.all([
      openLongConversation(page),
      openReferenceThread(reference),
    ]);
    await reservePagesRail(reference);
    const pages = [reference, page];
    await Promise.all(pages.map(waitForMessages));
    await addFolderControl(reference, page);
    async function compare(selector?: string) {
      const [expected, actual] = await Promise.all(
        pages.map((p) => {
          return selector
            ? p.locator(selector).screenshot(screenshotOptions)
            : p.screenshot(screenshotOptions);
        }),
      );
      await compareToPreview(expected, actual, info);
    }
    // Historical replies in the approved prototype lack the newly required identity row.
    // Reuse the reference's own icon, label and .agent styling; all other visual data stay frozen.
    await reference.evaluate(() => {
      const source = document.querySelector<HTMLElement>(".agentIdentity")!;
      for (const answer of document.querySelectorAll(".transcript .answer")) {
        const row = document.createElement("div");
        row.className = "agent";
        const badge = document.createElement("span");
        badge.append(source.querySelector("svg")!.cloneNode(true));
        row.append(badge, document.createTextNode(source.textContent!.trim()));
        answer.before(row);
      }
      const feed = document.querySelector<HTMLElement>(".transcript")!;
      feed.scrollTop = feed.scrollHeight;
    });
    await expect(page.locator(".assistantResponse > .agent")).toHaveCount(42);
    await compare(".shell");
    for (const p of pages) await p.locator(".turnMarks button").nth(38).hover();
    await compare(".turnPreview");
    for (const p of pages)
      await p
        .locator(".pinnedChatTitle")
        .getByRole("button", { name: "Conversation options" })
        .click();
    // The folder action extends the approved menu. Check all item labels and placement.
    const move = page.getByRole("menuitem", { name: "Move to folder", exact: true });
    await expect(move).toBeEnabled();
    const additionalItem = await move.evaluate((element) => element.outerHTML);
    await reference.getByRole("menuitem", { name: "Rename conversation" }).evaluate(
      (rename, html) => rename.insertAdjacentHTML("afterend", html),
      additionalItem,
    );
    await compare(".actionList");
    for (const p of pages)
      await p.getByRole("menuitem", { name: "Delete conversation" }).click();
    await compare(".deleteDialog");
  } finally {
    await reference.close();
  }
});
