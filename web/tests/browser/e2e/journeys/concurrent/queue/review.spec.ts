import { expect, test } from "../../../../../coverage/fixture";
import { openSecondTab, startConversation } from "../tabs";

test("a rejected tool finishes its turn while queued messages wait for explicit resume", async ({ page }) => {
  const first = await startConversation(page, "Reserve one copy of Piranesi at the West branch");
  const next = "Check availability for Piranesi at North";
  await first.send(next);
  await expect(page.locator(".queue")).toContainText(next);
  await page.getByRole("button", { name: "Pause queue", exact: true }).click();
  await expect(page.locator(".queueHeading")).toContainText("Queue paused");
  await first.waitForApproval();
  await page.getByRole("button", { name: "Reject", exact: true }).click();

  const turn = page.locator(".assistantResponse").last();
  await expect(turn.locator(".answer").first()).toBeVisible();
  await expect(first.questions).toHaveCount(1);
  await expect(page.locator(".queue")).toContainText(next);

  const second = await openSecondTab(page);
  await second.page.getByRole("button", { name: "Resume queue", exact: true }).click();
  await expect(second.questions).toHaveCount(2);
  await expect(second.questions.last()).toHaveText(next);
  await expect(second.primaryEvidence).toHaveAttribute("href", /inventory\/north\/piranesi/);
  await page.reload();
  await expect(first.questions).toHaveCount(2);
  await expect(page.locator(".queue")).toHaveCount(0);
});
