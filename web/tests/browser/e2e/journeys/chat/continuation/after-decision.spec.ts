import { verifiedReport } from "./verified-report";
import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { availableCopies } from "../../concurrent/tabs";

for (const decision of ["Approve", "Reject"] as const) {
  test(
    "the bookstore continues working after " +
      decision +
      " and produces a sourced final answer",
    async ({ page }) => {
      const workspace = new Workspace(page);
      await workspace.open();
      const store =
        process.env.TACT_BOOKSTORE_ORIGIN ?? "http://localhost:6174";
      const inventory = await page.context().newPage();
      await inventory.goto(
        new URL("/inventory/central/invisible-cities", store).href,
      );
      const before = await availableCopies(inventory);
      expect(before).toBeGreaterThan(1);
      await workspace.newConversation();
      await workspace.send(
        "Reserve one copy of Invisible Cities at the Central branch and give me the resulting stock and book details, then email me the result.",
      );
      await workspace.waitForApproval();
      const turn = page.locator(".assistantResponse").last();
      await page.getByRole("button", { name: decision, exact: true }).click();
      if (decision === "Reject") {
        await expect(turn.locator(".activityToggle")).toContainText("Tool action rejected");
        await expect(turn.locator(".answer")).toHaveCount(0);
      }
      await expect(turn.locator(".live")).toContainText(
        /checking current stock after the tool decision/i,
      );
      await expect(
        page.getByRole("button", { name: "Stop conversation" }),
      ).toBeVisible();
      await expect(turn.locator(".proposal")).toHaveCount(0);
      await expect(turn.locator(".streamingAnswer")).toBeVisible();

      const total = decision === "Approve" ? before - 1 : before;
      await verifiedReport(turn, store, total, decision);
      await page.reload();
      await verifiedReport(turn, store, total, decision);
      await inventory.reload();
      expect(await availableCopies(inventory)).toBe(total);
      if (decision === "Approve") {
        const href = await turn
          .locator('a[href*="/reservations/"]')
          .getAttribute("href");
        expect(new URL(href!).origin).toBe(store);
        await inventory.goto(href!);
        await expect(
          inventory.getByRole("heading", { name: "Invisible Cities" }),
        ).toBeVisible();
        await expect(
          inventory
            .locator("dt")
            .filter({ hasText: "Quantity" })
            .locator("+ dd"),
        ).toHaveText("1");
      }
    },
  );
}
