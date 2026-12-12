import { expect, test } from '../../../../coverage/fixture';
import { showCandidate, snapshot } from '../../support/control-snapshot';

for (const language of ['en', 'he']) {
  test(`message action comparison remains isolated and interactive in ${language}`, async ({ page }) => {
    await showCandidate(page, snapshot('stopped', null), { language, appearance: 'light' });
    await expect(page.locator('.writingDesk textarea')).toBeVisible();
    await page.goto('/#/design/message-actions');
    await expect(page.locator('.messageDesign')).toBeVisible();
    await expect(page.locator('.designOption')).toHaveCount(3);
    const option = page.locator('.designOption').first();
    await option.locator('.designMessage').hover();
    await option.locator('[data-demo-edit]').click();
    const editor = option.locator('textarea');
    await editor.fill(language === 'he' ? 'בדוק גם בסניף צפון' : 'Also check the North branch');
    await option.locator('[data-demo-save]').click();
    await expect(option.locator('.designMessageText')).toHaveText(language === 'he' ? 'בדוק גם בסניף צפון' : 'Also check the North branch');
    await option.locator('[data-demo-choose]').click();
    await expect(option.locator('[data-demo-choose]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.designChoiceStatus')).not.toBeEmpty();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  });
}

test.describe('compact touch comparison', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 780 } });
  test('Hebrew dark controls remain visible, editable and motion-free with reduced motion', async ({ page }) => {
    await showCandidate(page, snapshot('stopped', null), { language: 'he', appearance: 'dark' });
    await expect(page.locator('.writingDesk textarea')).toBeVisible();
    await page.goto('/#/design/message-actions');
    await expect(page.locator('.messageDesign')).toBeVisible();
    for (const option of await page.locator('.designOption').all()) {
      await option.locator('[data-demo-edit]').tap();
      const editor = option.locator('textarea');
      await expect(editor).toBeFocused();
      expect(await option.locator('.designEditor').evaluate(element => element.getAnimations().length)).toBe(0);
      await editor.fill('טקסט נוסף בתצוגה');
      await option.locator('[data-demo-save]').tap();
      await expect(option.locator('.designMessageText')).toHaveText('טקסט נוסף בתצוגה');
      const bounds = await option.locator('[data-demo-edit]').boundingBox();
      expect(bounds!.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  });
});

test('preview edit transitions preserve their top anchor and return keyboard focus', async ({ page }) => {
  await showCandidate(page, snapshot('stopped', null));
  await expect(page.locator('.writingDesk textarea')).toBeVisible();
  await page.goto('/#/design/message-actions');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const option = page.locator('.designOption').nth(1);
  const message = option.locator('.designMessage');
  await message.hover();
  const before = await message.boundingBox();
  await option.locator('[data-demo-edit]').click();
  const after = await message.boundingBox();
  expect(Math.abs(after!.y - before!.y)).toBeLessThan(1);
  await expect(option.locator('textarea')).toBeFocused();
  await option.locator('textarea').press('Escape');
  await expect(option.locator('[data-demo-edit]')).toBeFocused();
});
