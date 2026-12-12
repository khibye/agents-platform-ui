import { mkdirSync } from 'node:fs';
import { repositoryPath } from '../../../../paths';
import { expect, test } from '../../../../../coverage/fixture';
import { showCandidate } from '../../../support/control-snapshot';
import { editableThread } from '../../chat/editing/fixture';
import { installAuditEngine, checkAccessibility } from '../../../accessibility/audit/check';

for (const language of ['en', 'he']) for (const appearance of ['light', 'dark']) for (const width of [1280, 390]) {
  test.describe(`${language}-${appearance}-${width}`, () => {
    test.use({ viewport: { width, height: 844 }, hasTouch: width === 390, bypassCSP: true });
    test('compact dot and multiline Editorial messages', async ({ page }, info) => {
      const thread = { ...editableThread(), queue: [], messages: [{ id: 'dot', role: 'user', content: '.', can_edit: true }] };
      await showCandidate(page, thread, { language, appearance });
      const block = page.locator('.userMessage');
      await expect(block.locator('.userMessageText')).toHaveText('.');
      await block.hover();
      const action = block.locator('.messageEditButton');
      await expect(block.locator('small')).toHaveCount(0);
      await expect(block.locator('.userMessageFooter')).toHaveText(language === 'he' ? 'עריכה' : 'Edit');
      const dot = await block.boundingBox(), hit = await action.boundingBox();
      expect(dot!.width).toBeGreaterThanOrEqual(168);
      expect(dot!.width).toBeLessThanOrEqual(220);
      expect(dot!.height).toBeLessThanOrEqual(width === 390 ? 64 : 48);
      expect(hit!.y).toBeGreaterThanOrEqual(dot!.y);
      expect(hit!.y + hit!.height).toBeLessThanOrEqual(dot!.y + dot!.height);
      expect(parseFloat(await action.evaluate(element => getComputedStyle(element).fontSize))).toBeLessThanOrEqual(10);
      if (width === 390) { expect(hit!.width).toBeGreaterThanOrEqual(44); expect(hit!.height).toBeGreaterThanOrEqual(44); }
      await installAuditEngine(page);
      await checkAccessibility(page, 'compact dot', info);
      mkdirSync(repositoryPath('.artifacts/editorial'), { recursive: true });
      await block.hover();
      await page.screenshot({ path: repositoryPath(`.artifacts/editorial/compact-dot-${language}-${appearance}-${width}.png`) });
      const multiline = language === 'he' ? 'בדוק את פירנזי בסניף מערב ועדכן כמה עותקים זמינים בחנות.\nכלול את שעות הפתיחה ומידע על הזמינות.\nאפשר לסכם בתשובה קצרה.' : 'Check Piranesi at the West branch and tell me how many copies are available today.\nInclude opening hours and the current availability.\nA short summary is enough.';
      const next = { ...thread, messages: [{ ...thread.messages[0], content: multiline }] };
      await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: { threads: [next] } }));
      await page.route('**/v1/threads/control-fixture', route => route.fulfill({ json: next }));
      await page.reload();
      await expect(block.locator('.userMessageText')).toHaveText(multiline);
      const body = await block.locator('.userMessageText').boundingBox(), box = await block.boundingBox();
      expect(box!.height - body!.height).toBeLessThanOrEqual(18);
      expect(await block.evaluate(element => getComputedStyle(element).marginRight)).toBe('0px');
      await installAuditEngine(page);
      await checkAccessibility(page, 'compact multiline', info);
      await block.hover();
      await page.screenshot({ path: repositoryPath(`.artifacts/editorial/compact-multiline-${language}-${appearance}-${width}.png`) });
      await action.focus(); await action.press('Enter');
      const editor = page.locator('.messageEditor textarea');
      await expect(editor).toBeFocused(); await expect(editor).toHaveValue(multiline);
      await editor.press('Escape'); await expect(action).toBeFocused();
    });
  });
}
