import { expect, test } from '../../../../../coverage/fixture';
import { openResponse } from './response';

for (const [language, width] of [
  ['en', 1280],
  ['he', 390],
] as const) {
  test(`reading panel can be repositioned and recovered in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openResponse(page, { language, appearance: 'light' });
    const trigger = page.locator('.unresolvedTrigger');
    await trigger.click();
    const panel = page.getByRole('dialog');
    const header = panel.locator('.readingHeader');
    const handle = header.locator('.readingMove');
    await expect(handle).toBeVisible({ timeout: 2000 });
    await panel.evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
    });
    const start = (await panel.boundingBox())!;
    const grip = (await header.boundingBox())!;
    await page.mouse.move(grip.x + grip.width / 2, grip.y + 12);
    await page.mouse.down();
    await page.mouse.move(grip.x + grip.width / 2 - 160, grip.y - 100, { steps: 10 });
    await page.mouse.up();
    const moved = (await panel.boundingBox())!;
    expect(Math.abs(moved.x - start.x) + Math.abs(moved.y - start.y)).toBeGreaterThan(50);
    await handle.focus();
    await handle.press('ArrowDown');
    await expect.poll(async () => (await panel.boundingBox())!.y).toBeGreaterThan(moved.y);
    await handle.press('Home');
    await expect.poll(async () => (await panel.boundingBox())!.y).toBeCloseTo(start.y, 0);
    await handle.click();
    await expect
      .poll(async () => {
        const box = (await panel.boundingBox())!;
        return Math.abs(box.x - start.x) + Math.abs(box.y - start.y);
      })
      .toBeGreaterThan(80);
    await page.setViewportSize({ width: 360, height: 460 });
    await expect(header.locator('.readingClose')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(panel).not.toHaveAttribute('data-positioned', '');
  });
}

test.describe('touch interaction', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 740 } });

  test('touch drag moves the header while a swipe scrolls the reasons', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openResponse(page, { language: 'he', appearance: 'dark' });
    await page.locator('.unresolvedTrigger').tap();
    const panel = page.getByRole('dialog');
    await panel.evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
    });
    const start = (await panel.boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    async function swipe(x: number, y: number, delta: number) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 6; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x, y: y + (i * delta) / 6 }],
        });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await swipe(start.x + start.width / 2, start.y + 40, -90);
    await expect.poll(async () => (await panel.boundingBox())!.y).toBeCloseTo(start.y - 90, 0);
    const top = (await panel.boundingBox())!.y;
    const list = panel.locator('dl');
    const frame = (await list.boundingBox())!;
    await swipe(frame.x + 60, frame.y + 175, -125);
    await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
    await expect.poll(async () => (await panel.boundingBox())!.y).toBeCloseTo(top, 0);
    await cdp.detach();
  });
});

test('wheel scrolling the answer leaves its reading panel open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openResponse(page, { language: 'en', appearance: 'light' }, 30);
  await page.locator('.unresolvedTrigger').click();
  const pane = page.getByRole('main', { name: 'Conversation messages' });
  const bounds = (await pane.boundingBox())!;
  const start = await pane.evaluate((node) => node.scrollTop);
  await page.mouse.move(bounds.x + 100, bounds.y + bounds.height / 2);
  await page.mouse.wheel(0, 140);
  await expect.poll(() => pane.evaluate((node) => node.scrollTop)).toBeGreaterThan(start);
  await expect(page.getByRole('dialog')).toBeVisible();
});
