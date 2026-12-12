import { expect, test } from '../../../../../coverage/fixture';
import { install, longName } from './fixture';
for (const language of ['en', 'he']) test(`empty folders, long names and outside form cancellation (${language})`, async ({ page }) => {
  await install(page, language);
  const empty = page.locator('.folderToggle[data-folder-id="reading"]');
  await expect(empty).not.toHaveAttribute('aria-expanded');
  await empty.click();
  await expect(empty).not.toHaveAttribute('aria-expanded');
  const folder = page.locator('.folderToggle[data-folder-id="research"]');
  await expect(folder.locator('.listTitle')).toHaveAttribute('data-overflow');
  await folder.hover();
  await expect(page.getByRole('tooltip')).toHaveText(longName);
  await page.locator('.newFolderTrigger').click();
  const form = page.locator('.folderNameForm');
  await expect(form).toBeVisible();
  const writer = page.locator('.writingDesk textarea');
  await writer.click();
  await expect(form).toHaveCount(0);
  await expect(writer).toBeFocused();
});

test('an outside click cannot cancel an acknowledged folder save in flight', async ({ page }) => {
  await install(page);
  const response = Promise.withResolvers<void>();
  await page.route('**/v1/folders', async route => {
    await response.promise;
    await route.fulfill({ json: { id: 'new', name: 'Busy folder', parent_id: null, revision: 0 } });
  });
  await page.locator('.newFolderTrigger').click();
  const form = page.locator('.folderNameForm');
  await form.getByRole('textbox').fill('Busy folder');
  await form.getByRole('textbox').press('Enter');
  await expect(form).toHaveAttribute('aria-busy', 'true');
  await page.locator('.writingDesk textarea').click();
  await expect(form).toBeVisible();
  await expect(form.getByRole('button').last()).toBeDisabled();
  response.resolve();
  await expect(form).toHaveCount(0);
});

for (const language of ['en', 'he']) test(`folder options have even spacing while chat actions keep their explicit group (${language})`, async ({ page }) => {
  await install(page, language);
  const trigger = page.locator('.folderRow').filter({ has: page.locator('[data-folder-id="reading"]') }).locator('.conversationMenu');
  await trigger.click();
  const items = page.getByRole('menuitem');
  const gaps = await items.evaluateAll(rows => rows.slice(1).map((row, index) => row.getBoundingClientRect().top - rows[index].getBoundingClientRect().bottom));
  expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await page.locator('.historyItem .conversationMenu').click();
  const archive = page.locator('[role="menuitem"][data-group-start]');
  await expect(archive).toHaveAttribute('data-group-start', 'true');
  expect(await archive.evaluate(row => parseFloat(getComputedStyle(row).marginTop))).toBe(6);
  await page.keyboard.press('Escape');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await trigger.click();
  const touchRows = await page.getByRole('menuitem').evaluateAll(rows => rows.map(row => ({
    top: row.getBoundingClientRect().top, bottom: row.getBoundingClientRect().bottom,
    height: row.getBoundingClientRect().height,
  })));
  for (const row of touchRows) expect(row.height).toBeGreaterThanOrEqual(44);
  const touchGaps = touchRows.slice(1).map((row, index) => row.top - touchRows[index].bottom);
  expect(Math.max(...touchGaps) - Math.min(...touchGaps)).toBeLessThan(1);
});
