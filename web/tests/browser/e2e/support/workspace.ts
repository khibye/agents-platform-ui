import { expect, type Page } from "@playwright/test";

export class Workspace {
  constructor(readonly page: Page) {}

  get editor() {
    return this.page.locator("textarea");
  }
  get questions() {
    return this.page.locator(".transcript .userMessageText");
  }
  get primaryEvidence() {
    return this.page
      .locator(".transcript .assistantResponse")
      .last()
      .locator(".citation a")
      .first();
  }
  get evidence() {
    return this.page.locator(".transcript .citation a");
  }

  async open() {
    await this.page.goto("/");
    await expect(this.page.locator(".workspaceOverview")).toBeVisible();
    const language = await this.page.locator("html").getAttribute("lang");
    if (language === "he")
      await this.page
        .getByRole("button", { name: "Switch to English" })
        .click();
    await expect(
      this.page.getByRole("heading", { name: "Workspace", exact: true }),
    ).toBeVisible();
  }

  async newConversation() {
    await this.page.getByRole("button", { name: /^Start a chat/ }).click();
    const chooser = this.page.getByRole("dialog");
    await chooser.getByRole("button", { name: /Bookstore/i }).click();
    await expect(this.editor).toBeFocused();
  }

  async send(text: string) {
    await this.editor.fill(text);
    await this.editor.press("Enter");
  }

  async waitForApproval() {
    await expect(
      this.page.getByRole("button", { name: "Approve", exact: true }),
    ).toBeVisible();
    await expect(this.editor).toBeVisible();
    await expect(this.editor).toBeDisabled();
  }
}
