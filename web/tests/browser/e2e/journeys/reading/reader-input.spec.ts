import { expect, test } from '../../../../coverage/fixture';
import { openLongConversation } from '../../support/long-thread';

test('keyboard browsing returns focus to its marker on Escape and to the transcript on jump', async ({
  page,
}) => {
  await openLongConversation(page);
  const marks = page.locator('.turnMarks button');
  await marks.last().focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await expect(marks.nth(1)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.turnMeta button')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.turnPreview')).toHaveCount(0);
  await expect(marks.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(marks.nth(2)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.transcript')).toBeFocused();
  await expect(marks.nth(2)).toHaveAttribute('aria-current', 'location');
});

test('composition commit and multiline editing preserve the draft across viewport changes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLongConversation(page);
  const editor = page.locator('textarea');
  await editor.fill('ספר 日本語');
  await editor.dispatchEvent('keydown', {
    key: 'Enter',
    keyCode: 229,
    bubbles: true,
    cancelable: true,
  });
  await expect(editor).toHaveValue('ספר 日本語', { timeout: 1500 });
  await editor.press('End');
  await editor.press('Shift+Enter');
  await editor.press('Control+Enter');
  await expect(editor).toHaveValue('ספר 日本語\n\n');
  await editor.fill('ספר 日本語 mixed draft\n'.repeat(70));
  await page.setViewportSize({ width: 620, height: 620 });
  const thumb = page.locator('.scrollHit i');
  await expect(thumb).toBeVisible();
  await editor.evaluate((element) => {
    element.scrollTop = 0;
  });
  const history = page.locator('.historyRail');
  await expect(history).toHaveAttribute('data-open', 'false');
  await expect(history).toHaveAttribute('aria-hidden', 'true');
  await expect(history).toHaveAttribute('inert', '');
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect.poll(() => history.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return Math.max(0, Math.min(innerWidth, bounds.right) - Math.max(0, bounds.left));
  })).toBeLessThanOrEqual(1);
  await expect(thumb).toBeInViewport({ ratio: 1 });
  await expect.poll(() => editor.evaluate((element) => element.clientHeight)).toBeGreaterThan(100);
  await thumb.hover();
  const grip = await thumb.boundingBox();
  const writingArea = await editor.boundingBox();
  if (!grip || !writingArea) throw new Error('The scroll thumb must be reachable.');
  expect(grip.x).toBeLessThan(writingArea.x + writingArea.width / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2, grip.y + 70, { steps: 7 });
  await page.mouse.up();
  await expect.poll(() => editor.evaluate((element) => element.scrollTop)).toBeGreaterThan(80);
  const bounds = await page.evaluate(() => ({
    composerTop: document.querySelector('textarea')!.getBoundingClientRect().top,
    transcriptBottom: document.querySelector('.transcript')!.getBoundingClientRect().bottom,
  }));
  expect(bounds.composerTop).toBeGreaterThanOrEqual(bounds.transcriptBottom);
  await expect(page.locator('.turnMarks button')).toHaveCount(42);
});

test.describe('touch reader', () => {
  test.use({ hasTouch: true, viewport: { width: 1000, height: 720 } });
  test('tapping a marker previews, tapping its prompt navigates', async ({ page }) => {
    await openLongConversation(page);
    const feed = page.locator('.transcript'),
      marks = page.locator('.turnMarks button');
    const top = await feed.evaluate((el) => el.scrollTop);
    await marks.nth(31).tap();
    await expect(page.locator('.turnPreview')).toBeVisible();
    expect(await feed.evaluate((el) => el.scrollTop)).toBe(top);
    const destination = await feed.evaluate(pane => {
      const anchor = pane.querySelectorAll('[data-turn-anchor]')[31];
      const top = pane.scrollTop + anchor.getBoundingClientRect().top - pane.getBoundingClientRect().top - 20;
      return Math.min(Math.max(0, top), pane.scrollHeight - pane.clientHeight);
    });
    await page.locator('.turnPrompt').tap();
    await expect(marks.nth(31)).toHaveAttribute('aria-current', 'location');
    await expect(page.locator('.turnPreview')).toHaveCount(0);
    await expect.poll(() => feed.evaluate((el) => el.scrollTop)).toBeCloseTo(destination, 0);
    expect(destination).toBeLessThan(top);
  });
});
