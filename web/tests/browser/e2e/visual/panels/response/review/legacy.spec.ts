import { expect, test } from "../../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../../support/control-snapshot";

test("older answers with no review offset distinguish the outcome from ordered activity", async ({
  page,
}) => {
  const thread = snapshot("stopped", null);
  const answer = {
    id: "answer",
    role: "assistant",
    content: "Reservation declined.",
    decision: "rejected",
    progress: [
      "Using the bookstore tool search_books.",
      "Using the bookstore tool reserve_book.",
      "Using the bookstore tool get_inventory.",
    ],
  };
  await showCandidate(page, { ...thread, messages: [answer] });
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    const turn = page
      .locator(".assistantResponse")
      .filter({ hasText: answer.content });
    await turn.locator(".activityToggle").click();
    const timeline = turn.locator(".timeline");
    await expect(timeline.locator("li")).toHaveText([
      /Search the book catalog/,
      /Request a reservation/,
      /Check branch inventory/,
    ]);
    await expect(timeline.locator(".activityDecision")).toHaveCount(0);
    const summary = turn.locator(".timeline ~ .reviewSummary");
    await expect(summary.locator(".activityDecision")).toContainText(
      "Tool action rejected",
    );
  }
});
