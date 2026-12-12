import { expect, type Page } from "@playwright/test";

export class Folders {
  constructor(private readonly page: Page) {}

  get history() {
    return this.page.locator("aside.sidebar");
  }

  toggle(name: string) {
    return this.history.getByRole("button", { name, exact: true });
  }

  async expand(name: string) {
    const toggle = this.toggle(name);
    await expect(toggle).toBeVisible();
    if ((await toggle.getAttribute("aria-expanded")) !== "true")
      await toggle.click();
  }

  async create(name: string, parent?: string) {
    if (parent) {
      await this.toggle("Folder options for " + parent).click();
      await this.page
        .getByRole("menuitem", { name: "New subfolder", exact: true })
        .click();
    } else {
      await this.toggle("New folder").press("Enter");
    }
    const editor = this.history.getByRole("textbox", {
      name: "Folder name",
      exact: true,
    });
    await editor.fill(name);
    await editor.press("Enter");
    await expect(this.toggle(name)).toBeVisible();
  }

  async moveChat(path: string) {
    await this.page
      .locator(".pinnedChatTitle")
      .getByRole("button", { name: "Chat options" })
      .click();
    await this.page.getByRole("menuitem", { name: "Move to folder" }).click();
    const picker = this.page.getByRole("dialog", { name: "Move to folder" });
    await expect(
      picker.getByRole("button", { name: "Unfiled", exact: true }),
    ).toHaveCount(0);
    await picker.getByRole("textbox", { name: "Folder path" }).fill(path);
    await picker
      .getByRole("button", { name: path, exact: true })
      .press("Enter");
    await picker.getByRole("button", { name: "Move", exact: true }).click();
    await expect(picker).toBeHidden();
  }
}
