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
    await folders.history
      .getByRole("combobox", { name: "תיקיית יעד" })
      .selectOption({ label: parent });
    await folders.toggle("העברה").click();
    await folders.expand(parent);
    await expect(folders.toggle(renamed)).toBeVisible();
    await folders.toggle(parent).click();
    await expect(folders.toggle(renamed)).toBeHidden();
    await option(parent, "מחיקת תיקייה");
    await folders.toggle("מחיקת תיקייה").click();
    await expect(folders.toggle(parent)).toBeHidden();
    await expect(folders.toggle(renamed)).toBeVisible();
    await page.reload();
    await expect(folders.toggle(renamed)).toBeVisible();
  } finally {
    await page.getByRole("button", { name: "Switch to English" }).click();
  }
});
