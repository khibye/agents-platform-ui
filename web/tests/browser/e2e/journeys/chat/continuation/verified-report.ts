import { inspectUnresolved } from "../../../support/conversation/unresolved";
import { expect, type Locator } from "@playwright/test";

export type Decision = "Approve" | "Reject";

export async function verifiedReport(
  turn: Locator,
  store: string,
  total: number,
  decision: Decision,
) {
  const approved = decision === "Approve";
  const badge = "Tool action " + (approved ? "approved" : "rejected");
  await expect(turn.locator(".answer").first()).toBeVisible();
  const activity = turn.getByRole("button", { name: "Run activity" });
  const decisionRecord = turn.locator(".activityDecision").filter({hasText: badge});
  if (!approved) await expect(activity).toContainText("Action rejected");
  await expect(decisionRecord).toBeHidden();
  await activity.click();
  await expect(decisionRecord).toBeVisible();
  const lines = await turn.locator(".timeline li").allTextContents();
  const review = lines.findIndex((line) => line.includes(badge));
  expect(review).toBeGreaterThan(0);
  expect(lines.slice(0, review).join(" ")).toMatch(/checking the bookstore catalog/i);
  expect(lines.slice(review + 1).join(" ")).toMatch(/checking current stock/i);
  await expect(turn.locator(".answer").first()).toContainText(
    approved ? /reserved/i : /rejected|declined/i,
  );
  const stock = turn.locator('a[href*="/inventory/central/invisible-cities"]');
  const book = turn.locator('a[href*="/books/invisible-cities"]');
  await expect(stock).toHaveAttribute(
    "href",
    store + "/inventory/central/invisible-cities",
  );
  await expect(stock.locator("../..").locator(".answer")).toContainText(
    new RegExp("\\b" + total + "\\b"),
  );
  await expect(book).toHaveAttribute("href", store + "/books/invisible-cities");
  const detail = book.locator("../..").locator(".answer");
  await expect(detail).toContainText(/Italo Calvino/);
  await expect(detail).toContainText(/paperback/i);
  const regional = turn.locator('a[href*="/inventory/north/invisible-cities"]');
  await expect(regional).toHaveAttribute(
    "href",
    store + "/inventory/north/invisible-cities",
  );
  await expect(regional.locator("../..").locator(".answer")).toContainText(
    /North.*0 cop/i,
  );
  await inspectUnresolved(turn.page(), [/email me the result/i]);
  await expect(turn.locator('a[href*="/reservations/"]')).toHaveCount(
    approved ? 1 : 0,
  );
  await expect(turn.locator(".proposal")).toHaveCount(0);
}
