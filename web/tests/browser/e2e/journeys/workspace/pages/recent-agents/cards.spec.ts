import { expect, test } from "../../../../../../coverage/fixture";
import type { Page } from "@playwright/test";

const thread = (id: string, title: string, agent_id: string, last_message_at: number, archived = false) => ({
  id, title, agent_id, last_message_at, archived, bookmarks: [], messages: [],
  queue: [], queue_revision: 0, cursor: 0, run: null,
});

async function workspace(page: Page, language = "en") {
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language, appearance: "dark", revision: 0 },
  }));
  const threads = [
    thread("choice", "Latest book chat", "bookstore", 1764162000005),
    thread("archived", "Archived mail chat", "mail", 1764162000004, true),
    thread("prior", "Older book chat", "bookstore", 1764162000003),
    thread("analytics", "Analytics chat", "analytics", 1764162000002),
    thread("historical", "Past records", "retired", 1764162000001),
  ];
  await page.route(url => url.pathname === "/v1/threads", route => route.fulfill({ json: { threads } }));
  await page.route("**/v1/threads/*", route => {
    const id = new URL(route.request().url()).pathname.split("/").at(-1);
    return route.fulfill({ json: threads.find(chat => chat.id === id) ?? null });
  });
  await page.goto("/#/workspace");
}

test("a used agent card opens the latest chat with just that agent's history", async ({ page }) => {
  await workspace(page);
  const cards = page.getByRole("region", { name: "Chasers you’ve used" });
  await expect(page.getByRole("button", { name: /^Start a chat/ })).toBeVisible();
  await expect(cards.getByRole("listitem")).toHaveCount(4);
  const card = cards.getByRole("button", { name: /^Bookstore/ });
  await expect(card).toHaveAccessibleName("Bookstore 2 chats");
  const mark = (await card.locator(".usedAgentSymbol").boundingBox())!;
  const label = (await card.locator(".usedAgentLabel").boundingBox())!;
  expect(mark.y + mark.height).toBeLessThan(label.y);
  expect(mark.x).toBe(label.x);
  const searchToggle = cards.getByRole("button", { name: "Search Chasers" });
  await searchToggle.focus();
  await page.keyboard.press("Tab");
  await expect(card).toBeFocused();
  await expect(card).toHaveCSS("outline-style", "solid");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const frameInTrack = () => card.evaluate(node => {
    const cardBox = node.getBoundingClientRect();
    const trackBox = node.closest(".usedAgentTrack")!.getBoundingClientRect();
    return [cardBox.x - trackBox.x, cardBox.y - trackBox.y, cardBox.width, cardBox.height];
  });
  const frame = await frameInTrack();
  await card.hover();
  await expect(card.locator(".usedAgentSymbol")).toHaveCSS("translate", "0px -2px");
  await expect(card).not.toHaveCSS("box-shadow", "none");
  expect(await frameInTrack()).toEqual(frame);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(card.locator(".usedAgentSymbol")).toHaveCSS("translate", "none");
  await expect(card.locator(".usedAgentArrow")).toHaveCSS("translate", "none");
  const search = cards.getByRole("textbox", { name: "Search Chasers" });
  await searchToggle.press("Enter");
  await expect(search).toBeFocused();
  await expect(search).toHaveAttribute("placeholder", "Search");
  await search.fill("no such agent");
  await expect(cards.getByRole("status")).toHaveText("No matching Chasers.");
  await search.press("Escape");
  await expect(cards.getByRole("listitem")).toHaveCount(4);
  await expect(searchToggle).toBeFocused();
  await searchToggle.press("Enter");
  await search.fill("BOOK");
  await expect(cards.getByRole("listitem")).toHaveCount(1);
  await cards.getByRole("button", { name: /^Bookstore/ }).press("Enter");
  await expect(page).toHaveURL(/#\/chat\/choice$/);
  const history = page.getByRole("complementary", { name: "History" });
  await expect(history.getByRole("button", { name: /1 selected/ })).toBeVisible();
  await expect(history.getByRole("button", { name: "Older book chat", exact: true })).toBeVisible();
  await expect(history.getByRole("button", { name: "Analytics chat" })).toHaveCount(0);
});

test("used agents scroll in Hebrew and reveal matching archived chats", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await workspace(page, "he");
  const cards = page.getByRole("region", { name: "צ׳ייסרים שהשתמשת בהם" });
  const list = cards.getByRole("list");
  await expect(cards.getByRole("listitem")).toHaveCount(4);
  expect(await list.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  expect(await page.locator("html").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390);
  await cards.getByRole("button", { name: "חיפוש צ׳ייסרים שהשתמשת בהם" }).click();
  const search = cards.getByRole("textbox");
  const fieldWidth = (await search.boundingBox())!.width;
  const sectionWidth = (await cards.boundingBox())!.width;
  expect(fieldWidth).toBeGreaterThan(sectionWidth / 2);
  await search.fill("דואר");
  const mail = cards.getByRole("button", { name: /^דואר/ });
  const restingBorder = await mail.evaluate(node => getComputedStyle(node).borderTopColor);
  await mail.hover();
  await page.mouse.down();
  await expect(mail).toHaveCSS("box-shadow", "none");
  await expect(mail).toHaveCSS("outline-style", "none");
  await expect(mail).toHaveCSS("border-top-color", restingBorder);
  await page.mouse.up();
  await expect(page).toHaveURL(/workspace\?history=1$/);
  const history = page.getByRole("complementary", { name: "היסטוריה" });
  await expect(history.getByRole("button", { name: /Archived mail chat/ })).toBeVisible();
  await expect(history.getByRole("button", { name: "Latest book chat" })).toHaveCount(0);
});

test("populated Workspace fits desktop and scrolls when space runs out", async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 859 });
  await workspace(page);
  const cards = page.getByRole("region", { name: "Chasers you’ve used" });
  await expect(cards.getByRole("listitem")).toHaveCount(4);
  const canvas = page.locator(".homeShell .work");
  const overflow = () => canvas.evaluate(node => node.scrollHeight - node.clientHeight);
  await expect(canvas).toHaveCSS("overflow-y", "auto");
  await expect.poll(overflow).toBe(0);
  await page.setViewportSize({ width: 390, height: 620 });
  await expect.poll(overflow).toBeGreaterThan(0);
  const card = cards.getByRole("button", { name: /^Bookstore/ });
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeInViewport();
  expect(await canvas.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
