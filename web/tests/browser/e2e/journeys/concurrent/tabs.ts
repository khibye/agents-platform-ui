import { expect, type Page, type Route } from "@playwright/test";
import { Workspace } from "../../support/workspace";

export async function startConversation(page: Page, prompt: string) {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await workspace.send(prompt);
  await expect(page).toHaveURL(/#\/chat\/(?!draft)/);
  return workspace;
}

export async function openSecondTab(page: Page) {
  const second = await page.context().newPage();
  await second.goto(page.url());
  return new Workspace(second);
}

/** Let the other tab finish a real command while this request remains in flight. */
export async function delayControl(page: Page) {
  const arrived = Promise.withResolvers<Route>();
  await page.route(
    "**/v1/threads/*/control",
    (route) => arrived.resolve(route),
    { times: 1 },
  );
  return { arrived: arrived.promise };
}

export async function availableCopies(inventory: Page) {
  const amount = inventory
    .locator("dt")
    .filter({ hasText: "Available" })
    .locator("+ dd");
  await expect(amount).toHaveText(/\d+ copies?/);
  return Number.parseInt(await amount.innerText(), 10);
}
