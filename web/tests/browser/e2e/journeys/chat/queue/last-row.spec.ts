import { expect, test } from "../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../support/control-snapshot";

for (const width of [1280, 390]) {
  test(`the last short queue label is fully visible at the scroll boundary at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 710 });
    const fixture = snapshot("stopped", null);
    const queue = Array.from({ length: 24 }, (_, index) => ({
      id: "queued-" + index,
      text: index === 23 ? "z" : "Message " + index,
      editing: false,
    }));
    await showCandidate(page, { ...fixture, queue });
    const list = page.locator(".queue");
    await expect(list.getByRole("group")).toHaveCount(24);
    await list.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
    });

    const row = list.getByRole("group").last();
    const label = row.getByText("z", { exact: true });
    await expect(label).toHaveText("z");
    const visibility = await label.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { left, top, right, bottom } = range.getBoundingClientRect();
      const inset = 0.5;
      return [left + inset, right - inset].every((x) =>
        [top + inset, bottom - inset].every(
          (y) => document.elementFromPoint(x, y) === element,
        ),
      );
    });
    expect(visibility).toBe(true);
    await expect(row).toBeInViewport({ ratio: 1 });
  });
}
