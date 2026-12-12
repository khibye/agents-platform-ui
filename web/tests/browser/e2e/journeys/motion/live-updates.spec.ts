import type { Page } from '@playwright/test';
import { test, expect } from '../../../../coverage/fixture';
import { snapshot } from '../../support/control-snapshot';
import { Workspace } from '../../support/workspace';

async function service(page: Page) {
  let revision = 1;
  let order = ['Alpha', 'Beta', 'Gamma'];
  let count = 3;
  function rows() {
    return order.map((title, index) => ({
      ...snapshot('stopped', null),
      title: title + ' ' + revision,
      id: title.toLowerCase(),
      last_message_at: 1764162000000 - index * 60000,
      queue: Array.from({ length: count }, (_, n) => ({ id: 'q' + n, text: 'Item ' + n, editing: false })),
      revision, queue_revision: revision,
    }));
  }
  await page.route(url => url.pathname === '/v1/threads', route =>
    route.fulfill({ json: { threads: rows() } }));
  await page.route(url => /^\/v1\/threads\/(alpha|beta|gamma)$/.test(url.pathname), route =>
    route.fulfill({ json: rows().find(row => route.request().url().endsWith('/' + row.id)) }));
  return async (nextOrder: string[], nextCount = count) => {
    revision++;
    order = nextOrder;
    count = nextCount;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  };
}

for (const surface of ['recent', 'history']) {
  test(surface + ' rows travel from their previous position only when order changes', async ({ page }) => {
    const change = await service(page);
    await new Workspace(page).open();
    if (surface === 'history') await page.locator('.resumeRow').first().click();
    const selector = surface === 'recent' ? '.resumeRow' : '.historyItem';
    const first = page.locator(selector).first();
    await expect(first).toContainText('Alpha 1');

    // Observe the browser's animation, including its actual midpoint geometry.
    await page.evaluate(selector => {
      const original = Element.prototype.animate;
      const distances: number[] = [];
      Object.assign(window, { distances });
      Element.prototype.animate = function (...args) {
        const animation = original.apply(this, args);
        if (this.matches(selector)) {
          animation.pause();
          animation.currentTime = 90;
          distances.push(Math.abs(parseFloat(getComputedStyle(this).translate.split(' ')[1]) || 0));
          animation.play();
        }
        return animation;
      };
    }, selector);
    await change(['Gamma', 'Alpha', 'Beta']);
    await expect(first).toContainText('Gamma 2');
    const distances = () => page.evaluate(() => (window as Window & { distances: number[] }).distances);
    const measured = await distances();
    expect(measured.length).toBe(3);
    expect(measured.every(px => px > 1)).toBe(true);
    await change(['Gamma', 'Alpha', 'Beta']);
    await expect(first).toContainText('Gamma 3');
    expect(await distances()).toEqual(measured);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await change(['Alpha', 'Gamma', 'Beta']);
    await expect(first).toContainText('Alpha 4');
    expect(await distances()).toEqual(measured);
  });
}

test('a live queue count retargets from the painted number and skips travel under reduced motion', async ({ page }) => {
  const change = await service(page);
  await new Workspace(page).open();
  await page.locator('.resumeRow').first().click();
  const count = page.locator('.queueCount');
  const painted = count.locator('.countPaint');
  await expect(painted).toHaveAttribute('data-count', '3');
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 3000));
  const order = ['Alpha', 'Beta', 'Gamma'];
  await change(order, 23);
  await expect(count).toHaveText('23');
  await page.clock.runFor(64);
  const midway = Number(await painted.getAttribute('data-count'));
  expect(midway).toBeGreaterThan(3);
  expect(midway).toBeLessThan(23);
  await change(order, 2);
  await expect(count).toHaveText('2');
  expect(Number(await painted.getAttribute('data-count'))).toBe(midway);
  await page.clock.runFor(200);
  await expect(painted).toHaveAttribute('data-count', '2');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await change(order, 13);
  await expect(count).toHaveText('13');
  await expect(painted).toHaveAttribute('data-count', '13');
});
