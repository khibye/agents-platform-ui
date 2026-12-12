import type { Locator } from "@playwright/test";

export async function configurePersonalHeaders(editor: Locator) {
  const authentication = editor.getByRole("button", { name: "Authentication", exact: true });
  await authentication.click();
  await editor.getByRole("radio", { name: "Personal credentials", exact: true }).check();
  await editor.getByRole("textbox", { name: "Header name", exact: true }).fill("X-Api-Key");
  await editor.getByRole("textbox", { name: "Credential label", exact: true }).fill("API key");
  await editor.getByRole("textbox", { name: "Where to find the value", exact: true }).fill("Open the account settings and create an API key.");
  await authentication.click();
}
