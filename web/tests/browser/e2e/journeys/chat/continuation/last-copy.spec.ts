import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { availableCopies } from "../../concurrent/tabs";

test("two independent approvals for the final copy produce exactly one reservation and two settled conversations", async ({
  page,
}) => {
  const store = process.env.TACT_BOOKSTORE_ORIGIN ?? "http://localhost:6174";
  const stockPath = "/inventory/north/left-hand";
  const source = await page.context().newPage();
  await source.goto(new URL(stockPath, store).href);
  expect(await availableCopies(source)).toBe(1);
  const peer = await page.context().newPage();
  const tabs = [new Workspace(page), new Workspace(peer)];
  await Promise.all(
    tabs.map(async (chat) => {
      await chat.open();
      await chat.newConversation();
      await chat.send(
        "Reserve one copy of The Left Hand of Darkness at North branch.",
      );
      await chat.waitForApproval();
    }),
  );
  expect(tabs[0].page.url()).not.toBe(tabs[1].page.url());
  await Promise.all(
    tabs.map((chat) =>
      chat.page.getByRole("button", { name: "Approve", exact: true }).click(),
    ),
  );

  for (const chat of tabs) {
    const turn = chat.page.locator(".assistantResponse");
    await expect(turn.locator(".answer").first()).toBeVisible();
    await turn.getByRole("button", { name: "Run activity" }).click();
    await expect(
      turn.getByRole("listitem").filter({ hasText: /^Tool action approved · / }),
    ).toBeVisible();
    const stock = turn.locator('a[href*="' + stockPath + '"]').last();
    await expect(stock).toHaveAttribute("href", store + stockPath);
    await expect(stock.locator("../..").locator(".answer")).toContainText(
      /0 copies/,
    );
    await expect(
      chat.page.getByRole("button", { name: "Stop chat" }),
    ).toHaveCount(0);
  }
  const results = await Promise.all(
    tabs.map((chat) => chat.page.locator('a[href*="/reservations/"]').count()),
  );
  expect([...results].sort()).toEqual([0, 1]);
  await source.reload();
  expect(await availableCopies(source)).toBe(0);
  const winner = tabs[results.indexOf(1)],
    loser = tabs[results.indexOf(0)];
  const receipt = await winner.page
    .locator('a[href*="/reservations/"]')
    .getAttribute("href");
  await source.goto(receipt!);
  await expect(
    source.getByRole("heading", { name: "The Left Hand of Darkness" }),
  ).toBeVisible();
  await expect(
    source.locator("dt").filter({ hasText: "Quantity" }).locator("+ dd"),
  ).toHaveText("1");
  await loser.page.reload();
  const response = loser.page.locator(".assistantResponse");
  await expect(response.locator(".answer").first()).toContainText(
    /no copies were reserved/i,
  );
  await expect(response.locator('a[href*="/reservations/"]')).toHaveCount(0);
  await loser.send("Hi");
  await expect(loser.page.locator(".answer").last()).toHaveText(
    "Which book would you like me to look up?",
  );
});
