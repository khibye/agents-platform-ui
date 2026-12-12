import { expect, test } from '../../../../coverage/fixture';
import { openLongConversation } from '../../support/long-thread';

test('a stationary marker does not reopen its preview after composer focus or local send', async ({
  page,
}) => {
  await openLongConversation(page);
  const marks = page.locator('.turnMarks button'),
    editor = page.locator('textarea');
  await marks.nth(31).click();
  await marks.nth(32).hover();
  await expect(page.locator('.turnPreview')).toBeVisible();
  await editor.focus();
  await expect(page.locator('.turnPreview')).toHaveCount(0);
  await marks.nth(30).hover();
  await expect(page.locator('.turnPreview')).toBeVisible();
  await page.route('**/v1/chat/completions', async (route) => {
    await route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
  });
  await editor.fill('Check Piranesi');
  await editor.press('Enter');
  await expect(page.locator('.turnPreview')).toHaveCount(0);
  await expect(page.locator('.jumpToLatest')).toHaveCount(0);
  await marks.last().hover();
  await expect(page.locator('.turnPreview')).toBeVisible();
});

test('local send cancels an in-flight smooth rail jump without a later backward frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openLongConversation(page);
  await page.route('**/v1/chat/completions', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.locator('textarea').fill('Check Piranesi');
  await page.evaluate(() => {
    (document.querySelectorAll('.turnMarks button')[31] as HTMLButtonElement).click();
    document.querySelector('textarea')!.form!.requestSubmit();
  });
  const gaps = await page.evaluate(async () => {
    const gaps = [];
    for (let frame = 0; frame < 40; frame++) {
      const pane = document.querySelector('.transcript')!;
      gaps.push(pane.scrollHeight - pane.clientHeight - pane.scrollTop);
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    return gaps;
  });
  expect(Math.max(...gaps)).toBeLessThanOrEqual(2);
  await expect(page.locator('.jumpToLatest')).toHaveCount(0);
});

test('a deliberate wheel scroll interrupts a send already gliding toward the latest turn', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openLongConversation(page);
  await page.route('**/v1/chat/completions', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  const pane = page.locator('.transcript');
  await expect(pane.locator('.question')).toHaveCount(42);
  await page.locator('textarea').fill('Check Piranesi');
  const readingOffset = await pane.evaluate(async (element) => {
    element.scrollTop = 200;
    await new Promise(requestAnimationFrame);
    document.querySelector('textarea')!.form!.requestSubmit();
    for (let frame = 0; frame < 12 && element.scrollTop < 320; frame++)
      await new Promise(requestAnimationFrame);
    if (element.scrollTop < 320 || element.scrollHeight - element.clientHeight - element.scrollTop < 20)
      throw new Error('Expected to interrupt the transcript in motion');
    element.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, bubbles: true }));
    element.scrollTop -= 120;
    return element.scrollTop;
  });
  await expect(page.locator('.jumpToLatest')).toBeVisible();
  await pane.evaluate(async () => {
    for (let frame = 0; frame < 24; frame++) await new Promise(requestAnimationFrame);
  });
  await expect.poll(() => pane.evaluate(element => element.scrollTop)).toBe(readingOffset);
});

for (const intent of ['wheel', 'pointer', 'key']) {
  test(`deliberate ${intent} navigation wins over the short local-send compositor handoff`, async ({ page }) => {
    await openLongConversation(page);
    await page.route('**/v1/chat/completions', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await page.locator('textarea').fill('Check Piranesi');
    await page.evaluate(intent => {
      document.querySelector('textarea')!.form!.requestSubmit();
      const pane = document.querySelector('.transcript')!;
      if (intent === 'wheel') pane.dispatchEvent(new WheelEvent('wheel', { deltaY: -180, bubbles: true }));
      else if (intent === 'pointer') pane.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      else pane.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
      pane.scrollTop = pane.scrollHeight - pane.clientHeight - 180;
    }, intent);
    await expect.poll(() => page.locator('.transcript').evaluate(pane => pane.scrollHeight - pane.clientHeight - pane.scrollTop)).toBeGreaterThanOrEqual(150);
    await expect(page.locator('.jumpToLatest')).toHaveCount(1);
  });
}
