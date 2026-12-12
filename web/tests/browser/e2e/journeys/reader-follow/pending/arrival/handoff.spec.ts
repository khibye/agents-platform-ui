import { expect, test } from "../../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../../support/control-snapshot";
import { deliver, holdReply } from "./stream";
import { distances, waitForMotion } from "./geometry";

for (const language of ["en", "he"]) {
  test(`sent times follow acknowledgement and dates follow the local day in ${language}`, async ({ page }) => {
    const [today, yesterday, earlier] = await page.evaluate(() => [0, 1, 3].map(daysAgo => {
      const day = new Date();
      day.setHours(12, 0, 0, 0);
      day.setDate(day.getDate() - daysAgo);
      return day.getTime();
    }));
    const thread = snapshot("running", null);
    await holdReply(page);
    await showCandidate(page, {
      ...thread,
      messages: [
        { id: "unknown", role: "user", content: "Older chat" },
        { id: "earlier", role: "user", content: "Earlier message", sent_at: earlier },
        { id: "yesterday", role: "user", content: "Yesterday's message", sent_at: yesterday },
        { id: "today", role: "user", content: "Today's message", sent_at: today },
      ],
    }, { language, appearance: language === "he" ? "dark" : "light" });
    const days = page.locator(".transcriptDay time");
    await expect(days).toHaveCount(3);
    await expect(days.nth(0)).not.toHaveText(/Today|Yesterday|היום|אתמול/);
    await expect(days.nth(1)).toHaveText(language === "he" ? /^אתמול · / : /^Yesterday · /);
    await expect(days.nth(2)).toHaveText(language === "he" ? /^היום · / : /^Today · /);
    const sent = page.locator(".transcriptSentTime");
    await expect(sent).toHaveCount(3);
    await expect(sent.last()).toHaveAttribute("datetime", new Date(today).toISOString());
    await page.waitForFunction(() => typeof window.emitActivityEvent === "function");
    await deliver(page, "delta", "Reply");
    await expect(page.locator(".streamingAnswer")).toHaveText("Reply");
    await expect(sent).toHaveCount(3);
    await deliver(page, "final", "Reply", today + 1000);
    await expect(sent).toHaveCount(4);
    await expect(sent.last()).toHaveAttribute("datetime", new Date(today + 1000).toISOString());
    await expect(days).toHaveCount(3);
  });
}

for (const language of ["en", "he"])
  for (const lines of [1, 18]) {
    test(
      "live disclosure keeps focus and normal spacing through partial and final in " +
        language +
        " (" +
        lines +
        " lines)",
      async ({ page }) => {
        const he = language === "he";
        const text = he
          ? "הספר זמין בסניף המרכזי."
          : "The book is available at Central.";
        const prompt = {
          id: "question",
          role: "user",
          content: he ? "האם הספר זמין?" : "Is the book available?",
        };
        const progress = Array.from(
          { length: 12 },
          (_, i) => (he ? "בדיקת סניף " : "Checking branch ") + i,
        );
        const thread = snapshot("running", null);
        await holdReply(page);
        await showCandidate(
          page,
          { ...thread, messages: [prompt], run: { ...thread.run, progress } },
          {
            language,
            appearance: he ? "dark" : "light",
          },
        );
        const control = page.locator(".activityToggle");
        await expect(control).toBeVisible();
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.waitForFunction(
          () => typeof window.emitActivityEvent === "function",
        );

        const initial = await distances(page);
        await control.click();
        await waitForMotion(page, true);
        await deliver(page, "delta", text);
        await expect(page.locator(".streamingAnswer")).toHaveText(text);
        await expect(control).toBeFocused();
        const partial = await distances(page);
        await control.press("Space");
        await waitForMotion(page, false);
        const result = Array(lines).fill(text).join("\n");
        await deliver(page, "final", result);
        await expect(page.locator(".answer")).toHaveText(result);
        await expect(page.locator(".activityDisclosure")).toHaveAttribute(
          "data-phase",
          "closed",
        );
        await expect(control).toBeFocused();
        const final = await distances(page);
        expect(final.remaining).toBeLessThanOrEqual(2);
        expect(Math.abs(final.end - partial.end)).toBeLessThanOrEqual(2);
        expect(final.header).toBe(initial.header);
        expect(final.dock).toBe(initial.dock);
        expect(final.pageTop).toBe(0);
      },
    );
  }
