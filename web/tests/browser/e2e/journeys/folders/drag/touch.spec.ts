import { expect, test } from '../../../../../coverage/fixture';
import { fixture } from './fixture';

test('holding the whole chat row enables touch dragging', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const state = await fixture(page);
  const row = page.locator('.historyItem').first();
  const position = { x: 10, y: 15 };
  await row.click({ trial: true, position });
  const source = await row.boundingBox();
  const point = (x: number, y: number) => [{ x, y }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(source!.x + position.x, source!.y + position.y) });
  await expect(page.locator('.historyItem[data-dragging]')).toBeVisible();
  const target = await page.locator('.folderToggle[data-folder-id="parent"]').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(target!.x + 50, target!.y + target!.height / 2) });
  await expect(page.locator('.folderRow[data-drop-hover]')).toContainText('A Parent');
  expect(state.writes).toHaveLength(0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => state.writes.length).toBe(1);
  expect(state.writes[0]).toMatchObject({ folder_id: 'parent' });
});

test('swiping a chat before the hold scrolls its section without starting a drag', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const state = await fixture(page, 0, null, 35);
  const row = page.locator('.historyItem').first();
  const body = row.locator('xpath=ancestor::*[contains(@class,"historySectionBody")][1]');
  const box = await body.boundingBox();
  const x = box!.x + 70, start = box!.y + box!.height - 25;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: start }] });
  for (let offset = 20; offset <= 100; offset += 20) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: start - offset }] });
    await page.waitForTimeout(20);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => body.evaluate(element => element.scrollTop)).toBeGreaterThan(20);
  await expect(page.locator('[data-dragging]')).toHaveCount(0);
  expect(state.writes).toHaveLength(0);
});
