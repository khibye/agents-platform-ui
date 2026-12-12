import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { Folders } from "./folders";

test("Hebrew folder controls move, rename and dissolve a directory without losing its child", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  const folders = new Folders(page);
  const parent = "מדף " + Date.now();
  const child = "קריאה";
  const renamed = child + " 2026";
  await folders.create(parent);
  await folders.create(child);
  await page.getByRole("button", { name: /Switch to Hebrew/ }).click();
  const option = async (folder: string, action: string) => {
    await folders.toggle("אפשרויות לתיקייה " + folder).click();
    await page.getByRole("menuitem", { name: action, exact: true }).click();
  };
  try {
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await option(child, "שינוי שם התיקייה");
    const editor = folders.history.getByRole("textbox", { name: "שם התיקייה" });
    await editor.fill(renamed);
    await editor.press("Enter");
    await option(renamed, "העברת תיקייה");
    const move = page.getByRole("dialog", { name: "העברת תיקייה" });
    await move.getByRole("textbox").fill(parent);
    await move.getByRole("button", { name: parent, exact: true }).click();
    await move.getByRole("button", { name: "העברה", exact: true }).click();
    await expect(move).toBeHidden();
    await folders.expand(parent);
    await expect(folders.toggle(renamed)).toBeVisible();
    await folders.toggle(parent).click();
    await expect(folders.toggle(renamed)).toBeHidden();
    await option(parent, "מחיקת תיקייה");
    await page.getByRole("dialog", { name: "מחיקת תיקייה" }).getByRole("button", { name: "מחיקת תיקייה", exact: true }).click();
    await expect(folders.toggle(parent)).toBeHidden();
    await expect(folders.toggle(renamed)).toBeVisible();
    await page.reload();
    await expect(folders.toggle(renamed)).toBeVisible();
  } finally {
    await page.getByRole("button", { name: "Switch to English" }).click();
  }
});
