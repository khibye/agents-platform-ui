import { expect, test } from '../../../../../coverage/fixture';
import { openLongConversation } from '../../../support/long-thread';

for (const via of ['marker', 'preview']) {
  test(`a ${via} jump leaves the index still on every transcript frame`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openLongConversation(page);
    const list = page.locator('.turnMarks');
    const marker = list.locator('button').nth(3);
    await expect(list.locator('button').last()).toHaveAttribute('aria-current', 'location');
    await list.hover();
    await page.mouse.wheel(0, -2000);
    await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBe(0);
    await marker.hover();
    await expect(page.locator('.turnPreview')).toBeVisible();
    const before = await marker.evaluate((node) => ({
      y: node.getBoundingClientRect().top,
      offset: node.parentElement!.scrollTop,
      transcript: document.querySelector('.transcript')!.scrollTop,
    }));

    if (via === 'marker') await marker.click();
    else await page.locator('.turnPrompt').click();

    const result = await marker.evaluate(async (node, before) => {
      const list = node.parentElement!;
      const pane = document.querySelector('.transcript')!;
      const anchor = pane.querySelectorAll('[data-turn-anchor]')[3];
      let settled = 0;
      const steps = new Set<number>();
      const deadline = performance.now() + 4000;
      while (performance.now() < deadline && settled < 3) {
        if (list.scrollTop !== before.offset || node.getBoundingClientRect().top !== before.y)
          throw new Error('The index moved during a transcript jump');
        if (!node.matches('.highlighted[aria-current="location"]'))
          throw new Error('An intermediate turn took selection');
        steps.add(pane.scrollTop);
        const gap = anchor.getBoundingClientRect().top - pane.getBoundingClientRect().top - 20;
        settled = Math.abs(gap) <= 1 ? settled + 1 : 0;
        await new Promise(requestAnimationFrame);
      }
      return { settled, steps: steps.size, top: pane.scrollTop };
    }, before);
    expect(result.settled).toBe(3);
    expect(result.steps).toBeGreaterThan(2);
    expect(result.top).toBeLessThan(before.transcript);
  });
}
