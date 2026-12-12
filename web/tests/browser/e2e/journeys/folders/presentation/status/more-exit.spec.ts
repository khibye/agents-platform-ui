import { expect, test } from "../../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../../support/control-snapshot";

test("History More gives way to the age only once after pointer dismissal", async ({ page }) => {
  const thread = {
    ...snapshot("stopped", null),
    last_user_message_at: Date.now() - 65000,
  };
  await showCandidate(page, thread);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const row = page.locator(".historyItem.current");
  const age = row.locator(".historyChatAge");
  const more = row.locator(".conversationMenu");
  await expect(age).toHaveText("1m");
  await more.click();
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(age).toHaveCSS("opacity", "0");
  await expect(more).toHaveCSS("opacity", "1");

  const samples = row.evaluate(async (row) => {
    const age = row.querySelector(".historyChatAge")!;
    const more = row.querySelector(".conversationMenu")!;
    const opacity = (element: Element) => Number(getComputedStyle(element).opacity);
    const frames = [];
    for (let frame = 0; frame < 28; frame++) {
      await new Promise(requestAnimationFrame);
      frames.push({
        exiting: Boolean(document.querySelector('.actionList[data-state="closed"]')),
        age: opacity(age),
        more: opacity(more),
      });
    }
    return frames;
  });
  await page.locator(".globalbar").click({ position: { x: 250, y: 20 } });
  const frames = await samples;
  const closing = frames.filter(frame => frame.exiting);
  expect(closing.length).toBeGreaterThan(0);
  expect(closing.every(frame => frame.age === 0 && frame.more === 1)).toBe(true);
  expect(frames.some(frame => frame.age > 0 && frame.more > 0)).toBe(false);
  await expect(age).toHaveCSS("opacity", "1");
  await expect(more).toHaveCSS("opacity", "0");

  await more.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await expect(more).toHaveCSS("opacity", "1");
  await expect(age).toHaveCSS("opacity", "0");
});
