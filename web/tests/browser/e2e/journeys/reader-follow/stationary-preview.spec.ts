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
