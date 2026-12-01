import { expect, test } from "../../../../../../../coverage/fixture";
import { center, openQueue } from "../fixture";

for (const language of ["en", "he"]) {
  test(`short drags preview an adjacent wrapped row without oscillation in ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 540, height: 850 });
    const phrase = language === "he" ? "בדוק את הסניף " : "Check the branch ";
    const { list, moves } = await openQueue(
      page,
      16,
      language,
      (i) => phrase.repeat(i === 2 ? 12 : 1) + i,
    );
    const source = list.locator(".queueGrip").nth(1);
    const neighbor = list.getByRole("group").nth(2);
    const start = await center(source);
    const top = (await neighbor.boundingBox())!.y;
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    const drag = (distance: number) =>
      page.mouse.move(start.x, start.y + distance);
    const shifted = () =>
      neighbor.evaluate(
        (el) => parseFloat(getComputedStyle(el).translate.split(" ")[1]) || 0,
      );
    await drag(9);
    await expect.poll(shifted).toBeLessThan(-20);
    await drag(7);
    await expect.poll(shifted).toBeLessThan(-20);
    await drag(2);
    await expect.poll(shifted).toBe(0);
    expect((await neighbor.boundingBox())!.y).toBeCloseTo(top, 0);
    await drag(9);
    await page.mouse.up();
    await expect.poll(() => moves.length).toBe(1);
    expect(moves[0]).toMatchObject({ id: "message-1", index: 2 });
  });
}
