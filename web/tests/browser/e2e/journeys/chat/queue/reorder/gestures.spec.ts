import { expect, test } from "../../../../../../coverage/fixture";
import { center, openQueue } from "./fixture";

test("the queue grip strengthens its dots without showing a hover circle", async ({ page }) => {
  const { list } = await openQueue(page, 2);
  await page.locator("html").evaluate(element => { element.dataset.theme = "dark"; });
  const grip = list.locator(".queueGrip").first();
  const before = await grip.boundingBox();
  await grip.hover();
  await expect(grip).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(grip.locator("svg")).toHaveCSS("stroke-width", "2.55px");
  await expect(grip.locator("svg")).toHaveCSS("color", "rgb(252, 248, 253)");
  expect(await grip.boundingBox()).toEqual(before);
});

test("dragging near the queue edge scrolls to later rows and moves only on release", async ({
  page,
}) => {
  const { list, moves } = await openQueue(page, 24);
  const grip = list.locator(".queueGrip").first();
  const from = await center(grip);
  const bounds = (await list.boundingBox())!;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, bounds.y + bounds.height - 6, { steps: 8 });
  await expect
    .poll(() => list.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(bounds.height);
  expect(moves).toHaveLength(0);
  await page.mouse.up();
  await expect.poll(() => moves.length).toBe(1);
  expect(moves[0].id).toBe("message-0");
  expect(moves[0].index).toBeGreaterThan(2);
  await expect(list.getByRole("group").nth(moves[0].index)).toContainText(
    "Queued message 1",
  );
});

test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 780 } });
  test("touch dragging a grip reorders Hebrew queue rows", async ({ page }) => {
    const { list, moves } = await openQueue(page, 3, "he");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const grips = list.locator(".queueGrip");
    const start = await center(grips.first());
    const end = await center(grips.last());
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    for (let i = 1; i <= 6; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          { x: end.x, y: start.y + ((end.y + 3 - start.y) * i) / 6 },
        ],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await cdp.detach();
    await expect(list.getByRole("group").last()).toContainText(
      "Queued message 1",
    );
    expect(moves).toMatchObject([{ id: "message-0", index: 2 }]);
  });
});
