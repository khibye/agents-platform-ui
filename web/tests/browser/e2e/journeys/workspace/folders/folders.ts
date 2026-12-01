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
      .getByRole("button", { name: "Conversation options" })
      .click();
    await this.page.getByRole("menuitem", { name: "Move to folder" }).click();
    const picker = this.page.getByRole("dialog", { name: "Move to folder" });
    await picker
      .getByRole("button", { name: path, exact: true })
      .press("Enter");
    await expect(picker).toBeHidden();
  }
}
