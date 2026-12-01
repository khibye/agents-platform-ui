import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

test("rename is inline, search can be dismissed and delete explicitly confirms the selected chat", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await workspace.send("Check availability of Piranesi");
  await expect(workspace.evidence.first()).toBeVisible();
  const title = "Inventory review – בקרת מלאי";
  const heading = page.locator(".pinnedChatTitle");
  await heading.getByRole("button", { name: "Conversation options" }).click();
  await page.getByRole("menuitem", { name: "Rename conversation" }).click();
  const edit = heading.getByRole("textbox");
  await expect(edit).toBeFocused();
  await edit.fill(title);
  await edit.press("Enter");
  await expect(heading.getByRole("heading")).toHaveText(title);
  const side = page.locator(".sidebar");
  await expect(
    side.getByRole("button", { name: title, exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await side
    .getByRole("button", { name: "Search conversations", exact: true })
    .click();
  const search = side.getByRole("textbox");
  await search.fill("  INVENTORY REVIEW  ");
  await expect(side.locator(".thread").first()).toContainText(title);
  await heading.click();
  await expect(search).toHaveCount(0);
  await heading.getByRole("button", { name: "Conversation options" }).click();
  await page.getByRole("menuitem", { name: "Delete conversation" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleDescription(
    "This permanently removes the conversation and its messages.",
  );
  await expect(dialog).toContainText(title);
  await expect(
    dialog.getByRole("button", { name: "Cancel", exact: true }),
  ).toBeFocused();
  await dialog
    .getByRole("button", { name: "Delete conversation", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".thread").filter({ hasText: title })).toHaveCount(
    0,
  );
});

test("Hebrew writing and English responses keep their alignment across a locale change", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await page.getByRole("button", { name: /Switch to Hebrew/ }).click();
  try {
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(workspace.editor).toHaveCSS("text-align", "right");
    const prompt = "בדוק את Piranesi בסניף Central";
    await workspace.send(prompt);
    await expect(workspace.evidence.first()).toBeVisible();
    const question = workspace.questions.first();
    await expect(question).toHaveText(prompt);
    const bounds = await page.locator(".transcript").evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const styles = getComputedStyle(el);
      const question = el.querySelector(".question")!.getBoundingClientRect();
      const evidence = el.querySelector(".citation a")!.getBoundingClientRect();
      return {
        questionGap: Math.abs(
          rect.right - parseFloat(styles.paddingRight) - question.right,
        ),
        evidenceGap: Math.abs(
          rect.left + parseFloat(styles.paddingLeft) - evidence.left,
        ),
      };
    });
    expect(bounds.questionGap).toBeLessThan(3);
    expect(bounds.evidenceGap).toBeLessThan(3);
    await page.getByRole("button", { name: "Switch to English" }).click();
    await expect(question).toHaveText(prompt);
  } finally {
    if ((await page.locator("html").getAttribute("lang")) === "he") {
      await page.getByRole("button", { name: "Switch to English" }).click();
    }
  }
});
