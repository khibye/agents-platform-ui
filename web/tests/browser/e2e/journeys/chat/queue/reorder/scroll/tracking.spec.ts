import { expect, test } from "../../../../../../../coverage/fixture";
import { center, openQueue } from "../fixture";

for (const language of ["en", "he"]) {
  test(`a held grip follows edge and wheel scrolling in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 540, height: 850 });
    const phrase =
      language === "he"
        ? "בדוק את המלאי בסניף "
        : "Check the branch inventory ";
    const { list, moves } = await openQueue(
      page,
      40,
      language,
      (i) => phrase.repeat((i % 4) + 1) + i,
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const grip = list.locator(".queueGrip").first();
    const start = await center(grip);
    const box = (await list.boundingBox())!;
    const edge = box.y + box.height - 7;
    const middle = box.y + box.height / 2;
    const scroll = () => list.evaluate((node) => node.scrollTop);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.wheel(0, 80);
    await expect.poll(scroll).toBeGreaterThan(74);
    await page.mouse.move(start.x, start.y + 5);
    await expect
      .poll(async () => Math.abs((await center(grip)).y - start.y - 5))
      .toBeLessThan(2);
    await page.mouse.move(start.x, edge, { steps: 4 });
    await expect.poll(scroll).toBeGreaterThan(190);
    expect(Math.abs((await center(grip)).y - edge)).toBeLessThan(2);
    await page.mouse.move(start.x, middle);
    const beforeWheel = await scroll();
    await page.mouse.wheel(0, 199);
    await expect.poll(scroll).toBeGreaterThan(beforeWheel + 160);
    await expect
      .poll(async () => Math.abs((await center(grip)).y - middle))
      .toBeLessThan(2);
    expect(moves).toHaveLength(0);
    const previous = await scroll();
    await page.mouse.up();
    await expect.poll(() => moves.length).toBe(1);
    await expect(list.getByRole("group").nth(moves[0].index)).toHaveAttribute(
      "data-queue-id",
      "message-0",
    );
    expect(Math.abs((await scroll()) - previous)).toBeLessThan(2);
  });
}
