import { expect, test } from "../../../../../coverage/fixture";
import { openLongConversation } from "../../../support/long-thread";

test("canceling a move from History returns focus and keeps an unsent draft", async ({ page }) => {
  await openLongConversation(page);
  const writer = page.locator(".writingDesk textarea");
  const draft = "Please check another branch.";
  await writer.fill(draft);
  const trigger = page.locator(".historyItem.current .conversationMenu");
  await trigger.focus();
  await trigger.press("Enter");
  await page.getByRole("menuitem", { name: "Move to folder", exact: true }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Move to folder", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(writer).toHaveValue(draft);
});
