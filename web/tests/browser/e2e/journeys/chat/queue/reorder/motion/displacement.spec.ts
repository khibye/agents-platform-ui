import { expect, test } from "../../../../../../../coverage/fixture";
import { center, openQueue } from "../fixture";
import { sampleRows } from "./frames";

test("the grip tracks the pointer and its neighbor glides into place before drop", async ({
  page,
}) => {
  const { list, moves } = await openQueue(page, 3);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const rows = list.getByRole("group");
  const grip = rows.first().locator(".queueGrip");
  const from = await center(grip);
  const to = await center(rows.nth(1).locator(".queueGrip"));
  const travel = to.y - from.y;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const initial = (await sampleRows(list, 0))[0];
  await page.mouse.move(from.x, from.y + travel / 3, { steps: 4 });
  const partial = (await sampleRows(list, 0))[0];
  expect(Math.abs(partial.source - initial.source - travel / 3)).toBeLessThan(
    2,
  );
  const samples = sampleRows(list, 600);
  await page.mouse.move(from.x, to.y + 2);
  const positions = await samples;
  const inFlight = positions.filter(
    (f) => f.neighbor < initial.neighbor - 1 && f.neighbor > initial.source + 1,
  );
  expect(
    new Set(inFlight.map((f) => Math.round(f.neighbor))).size,
  ).toBeGreaterThan(1);
  expect(positions.at(-1)!.neighbor).toBeCloseTo(initial.source, 0);
  await expect(page.getByRole("tooltip")).toBeHidden();
  expect(moves).toHaveLength(0);
  await page.mouse.up();
  await expect(rows.nth(1)).toContainText("Queued message 1");
  expect(moves).toMatchObject([{ id: "message-0", index: 1 }]);
});

test("reduced motion shifts RTL rows directly and Escape restores the original order", async ({
  page,
}) => {
  const { list, moves } = await openQueue(page, 3, "he");
  const rows = list.getByRole("group");
  const from = await center(rows.first().locator(".queueGrip"));
  const to = await center(rows.nth(1).locator(".queueGrip"));
  const initial = (await sampleRows(list, 0))[0];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const samples = sampleRows(list);
  await page.mouse.move(from.x, to.y + 2);
  const positions = await samples;
  expect(positions.at(-1)!.neighbor).toBeCloseTo(initial.source, 0);
  expect(
    positions.every(
      (f) =>
        Math.min(
          Math.abs(f.neighbor - initial.source),
          Math.abs(f.neighbor - initial.neighbor),
        ) < 1,
    ),
  ).toBeTruthy();
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect((await sampleRows(list, 0))[0]).toEqual(initial);
  await expect(rows.first()).toContainText("Queued message 1");
  expect(moves).toHaveLength(0);
});
