import { expect, test } from "../../../../coverage/fixture";
import { readOlder } from "./transcript/geometry";
import { openLongConversation } from "../../support/long-thread";

test("reading an older message, growing the composer and returning to the live edge", async ({
  page,
}) => {
  await openLongConversation(page);
  const feed = page.locator(".transcript");
  const editor = page.locator("textarea");
  const markers = page.locator(".turnMarks button");
  await expect(markers).toHaveCount(42);
  await expect(editor).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Jump to latest" }),
  ).toHaveCount(0);
  await readOlder(page, 16);
  await expect(markers.nth(16)).toHaveAttribute("aria-current", "location");
  await expect(page.locator(".turnMarks .highlighted")).toHaveCount(1);
  const latest = page.getByRole("button", { name: "Jump to latest" });
  await expect(latest).toBeVisible();

  const gap = () =>
    feed.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
  const gapBefore = await gap();
  const height = await editor.evaluate((el) => el.clientHeight);
  await editor.fill("Several lines of a new draft.\n".repeat(24));
  await expect
    .poll(() => editor.evaluate((el) => el.clientHeight))
    .toBeGreaterThan(height + 50);
  await expect
    .poll(async () => Math.abs((await gap()) - gapBefore))
    .toBeLessThan(3);
  await latest.click();
  await expect(latest).toHaveCount(0);
  await expect.poll(gap).toBeLessThan(2);
});

test("the header title scrolls manually while overflowed list titles reveal on hover", async ({
  page,
}) => {
  await openLongConversation(page);
  const title = page.locator(".pinnedChatTitle h1");
  const row = page.locator(".historyItem .thread").first();
  await title.hover();
  await expect(title).toHaveCSS("white-space", "nowrap");
  await expect(title).toHaveCSS("animation-name", "none");
  await page.mouse.wheel(0, 180);
  await expect
    .poll(() => title.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  await row.hover();
  await expect(row.locator(".listTitle > span")).toHaveCSS(
    "animation-name",
    "revealTitleEnd",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(row.locator(".listTitle > span")).toHaveCSS(
    "animation-name",
    "none",
  );
});
