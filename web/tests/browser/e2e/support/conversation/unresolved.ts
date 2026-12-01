import { expect, type Page } from "@playwright/test";

export async function inspectUnresolved(
  page: Page,
  points: (string | RegExp)[],
  responseIndex = -1,
) {
  const response = page.locator(".assistantResponse").nth(responseIndex);
  const trigger = response.getByRole("button", {
    name: `Unresolved (${points.length})`,
    exact: true,
  });
  await expect(trigger).toBeVisible();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: /Unresolved/i });
  await expect(dialog.locator("dt")).toHaveCount(points.length);
  for (const point of points) await expect(dialog).toContainText(point);
  await expect(dialog).toContainText(/system outside the bookstore/i);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator(".transcript")).not.toContainText(
    /system outside the bookstore/i,
  );
}
