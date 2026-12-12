import { mkdirSync } from 'node:fs';
import { repositoryPath } from '../../../../paths';
import { expect, test } from '../../../../../coverage/fixture';
import { showCandidate } from '../../../support/control-snapshot';
import { contrast } from './contrast';
import { editableThread } from '../../chat/editing/fixture';
import { installAuditEngine, checkAccessibility } from '../../../accessibility/audit/check';

test.use({ bypassCSP: true });
for (const language of ['en', 'he']) {
  for (const appearance of ['light', 'dark']) {
    for (const width of [1280, 390]) {
      test(`Editorial block ${language} ${appearance} at ${width}px`, async ({ page }, info) => {
        await page.setViewportSize({ width, height: 844 });
        const thread = editableThread();
        const text = language === 'he' ? 'בדוק כמה עותקים של פירנזי זמינים בסניף מערב.\nעדכן גם בשעות הפתיחה.' : 'Check Piranesi at West.\nInclude opening hours and available copies.';
        thread.messages[0].content = text;
        await showCandidate(page, thread, { language, appearance });
        const block = page.locator('.userMessage');
        const content = block.locator('.userMessageText');
        await expect(content).toHaveText(text);
        await expect(block.locator('.userMessageFooter')).toBeVisible();
        const style = await block.evaluate(element => ({
          fill: getComputedStyle(element).backgroundColor,
          edge: parseFloat(getComputedStyle(element).borderRightWidth),
          radius: parseFloat(getComputedStyle(element).borderRadius),
          right: element.getBoundingClientRect().right,
          left: element.getBoundingClientRect().left,
          parentRight: element.parentElement!.getBoundingClientRect().right,
        }));
        expect(style.fill).not.toBe('rgba(0, 0, 0, 0)');
        expect(style.edge).toBe(2);
        const footerInk = await block.locator('.userMessageFooter').evaluate(element => getComputedStyle(element).color);
        expect(contrast(footerInk, style.fill)).toBeGreaterThanOrEqual(4.5);
        expect(style.radius).toBeLessThanOrEqual(14);
        const margins = await block.evaluate(element => ({ left: getComputedStyle(element).marginLeft, right: getComputedStyle(element).marginRight }));
        expect(parseFloat(margins.left)).toBeGreaterThan(0);
        expect(parseFloat(margins.right)).toBe(0);
        await block.hover();
        const edit = block.getByRole('button', { name: language === 'he' ? 'עריכת הודעה' : 'Edit message', exact: true });
        const target = await edit.boundingBox();
        const box = await block.boundingBox();
        expect(target!.y + target!.height).toBeLessThanOrEqual(box!.y + box!.height);
        expect(target!.x + target!.width).toBeLessThanOrEqual(box!.x + box!.width);
        await installAuditEngine(page);
        await checkAccessibility(page, 'Editorial block', info);
        await edit.focus();
        await edit.press('Enter');
        const editor = page.locator('.messageEditor textarea');
        await expect(editor).toBeFocused();
        await expect(editor).toHaveValue(text);
        await expect(editor).toHaveAttribute('dir', 'auto');
        await expect(editor).toHaveCSS('direction', language === 'he' ? 'rtl' : 'ltr');
        await expect(editor).toHaveCSS('text-align', 'start');
        await editor.fill(text + '\nMore information');
        await checkAccessibility(page, 'Editorial editor', info);
        await editor.press('Escape');
        await expect(content).toHaveText(text);
        await expect(edit).toBeFocused();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
        if ((language === 'en' && appearance === 'light') || (language === 'he' && appearance === 'dark')) {
          mkdirSync(repositoryPath('.artifacts/editorial'), { recursive: true });
          await edit.evaluate(element => (element as HTMLElement).blur());
          await block.hover();
          await page.screenshot({ path: repositoryPath(`.artifacts/editorial/${language}-${appearance}-${width}.png`) });
        }
      });
    }
  }
}

for (const language of ['en', 'he']) {
  test(`a short ${language} message keeps a compact Editorial footer`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const thread = editableThread();
    thread.messages[0].content = language === 'he' ? 'שלום' : 'Hi';
    await showCandidate(page, thread, { language, appearance: 'dark' });
    const block = page.locator('.userMessage');
    await expect(block.locator('.userMessageFooter')).toBeVisible();
    const box = await block.boundingBox();
    expect(box!.width).toBeLessThan(230);
    expect(box!.height).toBeLessThan(125);
    const text = await block.locator('.userMessageText').boundingBox();
    const footer = await block.locator('.userMessageFooter').boundingBox();
    expect(footer!.y + footer!.height).toBeGreaterThan(text!.y);
    expect(footer!.x).toBeGreaterThanOrEqual(box!.x);
    expect(footer!.x + footer!.width).toBeLessThanOrEqual(box!.x + box!.width);
  });
}
