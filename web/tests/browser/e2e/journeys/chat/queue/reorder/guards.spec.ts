import { expect, test } from "../../../../../../coverage/fixture";
import {
  review,
  showCandidate,
  snapshot,
} from "../../../../support/control-snapshot";
import { openQueue } from "./fixture";

test("cancelling a pickup keeps the original order, tapping two grips moves the message", async ({
  page,
}) => {
  const { list, moves } = await openQueue(page, 3);
  const grips = list.locator(".queueGrip");
  await grips.first().press("Space");
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await expect(grips.first()).toBeFocused();
  await expect(list.getByRole("group").first()).toContainText(
    "Queued message 1",
  );
  expect(moves).toHaveLength(0);
  await grips.first().click();
  await grips.last().click();
  await expect(list.getByRole("group").last()).toContainText(
    "Queued message 1",
  );
  expect(moves).toMatchObject([{ id: "message-0", index: 2 }]);
});

test("an external revision cancels a picked up move", async ({ page }) => {
  const { list, moves, current } = await openQueue(page, 3);
  const grip = list.locator(".queueGrip").first();
  await grip.press("Space");
  await expect(grip).toHaveAttribute("aria-pressed", "true");
  const next = {
    ...current,
    revision: 1,
    queue_revision: 1,
    queue: current.queue.slice(1),
  };
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads: [next] } }),
  );
  await page.route("**/v1/threads/control-fixture", (route) =>
    route.fulfill({ json: next }),
  );
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(list.getByRole("group")).toHaveCount(2);
  await page.keyboard.press("Enter");
  expect(moves).toHaveLength(0);
});

test("approval keeps queued text readable and all reorder actions unavailable", async ({
  page,
}) => {
  const pending = snapshot(
    "approval",
    review([{ name: "reserve_book", description: "", args: { quantity: 1 } }]),
  );
  await showCandidate(page, {
    ...pending,
    queue: snapshot("stopped", null).queue,
  });
  const list = page.locator(".queue");
  await expect(list.getByRole("group")).toHaveCount(3);
  await expect(list.getByRole("button", { disabled: false })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Approve", exact: true }),
  ).toBeVisible();
});
