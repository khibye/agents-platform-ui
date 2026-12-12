import type { Page } from "@playwright/test";
import { expect, test } from "../../../../coverage/fixture";
import {
  openLongConversation,
  openReferenceThread,
} from "../../support/long-thread";
import { adoptHistoryControls, alignDesktopShell } from "../comparison/approved-shell";
import { approvedChatCopy } from '../comparison/copy/approved-copy';
import { compareToPreview } from "../comparison/compare";
import { screenshotOptions, sizes } from "../reference/states";

async function waitForMessages(page: Page) {
  await expect(page.locator(".question")).toHaveCount(42);
  await expect(page.locator("textarea")).toBeFocused();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.mouse.move(0, 0);
}

test("approved response, composer and floating surfaces coexist with chosen Editorial messages", async ({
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
    await alignDesktopShell(reference);
    const pages = [reference, page];
    await Promise.all(pages.map(waitForMessages));
    await adoptHistoryControls(reference, page);
    async function compare(selector?: string, last = false) {
      const [expected, actual] = await Promise.all(
        pages.map((p) => {
          return selector
            ? (last ? p.locator(selector).last() : p.locator(selector)).screenshot(screenshotOptions)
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
    // Keyboard focus now has an intentional plum ring absent in the prototype.
    // Compare resting composer surfaces in the same unfocused state; dedicated
    // keyboard/a11y journeys assert the visible focus treatment independently.
    await Promise.all(pages.map(p => p.evaluate(() => (document.activeElement as HTMLElement)?.blur())));
    // History and user messages were deliberately redesigned. Keep exact approved
    // leaf comparisons for unchanged content, plus canvas geometry; the Editorial
    // matrix separately verifies block shape, contrast, RTL and editing behavior.
    for (const selector of [".pinnedChatTitle", ".dock", ".transcript"]) {
      const [expected, actual] = await Promise.all(pages.map(p => p.locator(selector).boundingBox()));
      for (const axis of ["x", "y", "width", "height"] as const)
        expect(Math.abs(actual![axis] - expected![axis]), selector + " " + axis).toBeLessThan(2);
    }
    expect(await page.locator('.userMessageText').allTextContents()).toEqual(await reference.locator('.question').allTextContents());
    await expect(page.locator('.userMessageFooter')).toHaveCount(0);
    await compare(".pinnedChatTitle");
    await compare(".dock");
    await compare(".transcript .agent", true);
    await compare(".transcript .answer", true);
    // Compare the preview away from the viewport clamp, tested in the reader journeys.
    for (const p of pages) await p.locator(".turnMarks button").nth(20).hover();
    await compare(".turnPreview");
    for (const p of pages)
      await p
        .locator(".pinnedChatTitle")
        .getByRole("button", { name: /^(Chat|Conversation) options$/ })
        .click();
    await approvedChatCopy(reference);
    // The folder action extends the approved menu. Check all item labels and placement.
    const move = page.getByRole("menuitem", { name: "Move to folder", exact: true });
    await expect(move).toBeEnabled();
    const additionalItem = await move.evaluate((element) => element.outerHTML);
    await reference.getByRole("menuitem", { name: "Rename chat" }).evaluate(
      (rename, html) => rename.insertAdjacentHTML("afterend", html),
      additionalItem,
    );
    await compare(".actionList");
    for (const p of pages)
      await p.getByRole("menuitem", { name: "Delete chat" }).click();
    await approvedChatCopy(reference);
    await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeFocused();
    // Compare the approved dialog surface with space reserved for the redesigned
    // action row. Management tests cover the visible buttons and focus separately.
    await Promise.all(pages.map(p => p.addStyleTag({
      content: ".deleteDialog .confirmButtons { height: 40px; visibility: hidden; }",
    })));
    await compare(".deleteDialog");
  } finally {
    await reference.close();
  }
});
