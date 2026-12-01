import type { Page } from "@playwright/test";

export async function distances(page: Page) {
  return page.locator(".transcript").evaluate((pane) => {
    const rect = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect();
    return {
      end: rect(".dock").top - rect(".assistantResponse").bottom,
      remaining: pane.scrollHeight - pane.clientHeight - pane.scrollTop,
      header: rect(".pinnedChatTitle").top,
      dock: rect(".dock").top,
      pageTop: document.scrollingElement!.scrollTop,
    };
  });
}

export async function waitForMotion(page: Page, opening: boolean) {
  await page.waitForFunction(
    (open) => {
      const region = document.querySelector(".activityDisclosure")!;
      const height = region.getBoundingClientRect().height;
      return (
        region.getAttribute("data-phase") === (open ? "open" : "closing") &&
        height > 0 &&
        height < region.firstElementChild!.scrollHeight - 1
      );
    },
    opening,
    { polling: "raf" },
  );
}
