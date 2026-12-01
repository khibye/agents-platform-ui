import type { Page } from "@playwright/test";

// The approved content now shares the desktop viewport with the Pages rail.
// Keep the prototype frozen and render its content at the same available width.
export async function reservePagesRail(reference: Page) {
  await reference.addStyleTag({
    content: "@media (min-width: 821px) { .shell { margin-left: 66px; } }",
  });
}

// The approved history heading now has one extra action. Reserve its actual
// button in the reference so every surrounding control is still compared.
export async function addFolderControl(reference: Page, candidate: Page) {
  const heading = candidate.locator('.historyHeading');
  if (!(await heading.count())) return;
  const control = await heading.locator('.newFolderTrigger').evaluate(el => el.outerHTML);
  await reference.locator('.historyHeading button').first().evaluate((first, html) => {
    first.insertAdjacentHTML('beforebegin', html);
  }, control);
}
