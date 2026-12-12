import { expect, test } from "../../../../../../../coverage/fixture";
import { center, openQueue } from "../fixture";

test.use({ hasTouch: true, viewport: { width: 390, height: 780 } });

test("a short upward Hebrew touch drag places a message above a wrapped row", async ({
  page,
}) => {
  const { list, moves } = await openQueue(page, 24, "he", (i) =>
    i === 0 ? "בדוק אם נותר מלאי בחנות ".repeat(4) : "בדוק בסניף " + i,
  );
  const grip = list.locator(".queueGrip").nth(1);
  const start = await center(grip);
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [start],
  });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: start.x, y: start.y - 9 }],
  });
  await list.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
  expect(await list.evaluate((element) => element.scrollTop)).toBe(0);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await session.detach();
  await expect.poll(() => moves.length).toBe(1);
  expect(moves[0]).toMatchObject({ id: "message-1", index: 0 });
  await expect(list.getByRole("group").first()).toHaveAttribute(
    "data-queue-id",
    "message-1",
  );
});
