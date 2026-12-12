import { expect, type Page } from "@playwright/test";
import { Workspace } from "../../../support/workspace";

export async function populatedChat(page: Page) {
  const workspace = new Workspace(page);
  await page.setViewportSize({ width: 1080, height: 670 });
  await workspace.open();
  await workspace.newConversation();
  const long =
    "Check availability for Piranesi at Central branch.\n" +
    Array.from(
      { length: 22 },
      (_, i) =>
        "Inventory note " +
        (i + 1) +
        ": confirm the current availability for readers.",
    ).join("\n");
  await workspace.send(long);
  await expect(workspace.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/central\/piranesi/,
  );
  await workspace.send("Check availability of Piranesi at North branch");
  await expect(workspace.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/north\/piranesi/,
  );
  await expect(page.locator(".turnMarks button")).toHaveCount(2);
  return workspace;
}

export function position(page: Page) {
  return page.locator(".transcript").evaluate((el) => ({
    gap: el.scrollHeight - el.clientHeight - el.scrollTop,
    anchor: el.querySelector("[data-turn-anchor]")!.getBoundingClientRect().top,
    top: el.scrollTop,
  }));
}

export async function atBottom(page: Page) {
  await expect
    .poll(async () => Math.abs((await position(page)).gap), { timeout: 1800 })
    .toBeLessThanOrEqual(2);
  await expect(
    page.getByRole("button", { name: "Jump to latest" }),
  ).toHaveCount(0);
}

export function responseBoxes(page: Page, selector: string) {
  return page.locator(".transcript").evaluate(
    (el, selector) =>
      [...el.querySelectorAll(selector)].map((node) => {
        const rect = node.getBoundingClientRect();
        return { kind: node.classList[0], top: rect.top, bottom: rect.bottom };
      }),
    selector,
  );
}

export async function readOlder(page: Page, index = 0) {
  const destination = await page.locator(".transcript").evaluate((pane, index) => {
    const anchor = pane.querySelectorAll("[data-turn-anchor]")[index]!;
    const top =
      pane.scrollTop +
      anchor.getBoundingClientRect().top -
      pane.getBoundingClientRect().top -
      20;
    return Math.min(Math.max(0, top), pane.scrollHeight - pane.clientHeight);
  }, index);
  await page.locator(".turnMarks button").nth(index).click();
  await expect
    .poll(async () => Math.abs((await position(page)).top - destination))
    .toBeLessThanOrEqual(1);
}
