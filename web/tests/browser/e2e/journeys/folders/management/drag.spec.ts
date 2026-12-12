import { expect, test } from '../../../../../coverage/fixture';
import { install, row, pickup, over } from './fixture';
test('folder dragging restores hover branches, rejects descendants, and retries a failed acknowledged move', async ({
  page,
}) => {
  const state = await install(page);
  await row(page, 'a').click();
  await pickup(page, 'a');
  await over(page, 'ac');
  await expect(row(page, 'ac').locator('..')).not.toHaveAttribute('data-drop-hover');
  await page.mouse.up();
  expect(state.writes).toHaveLength(0);
  await pickup(page, 'a');
  await over(page, 'b');
  await expect(row(page, 'b')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(row(page, 'b')).toHaveAttribute('aria-expanded', 'false');
  state.fail(true);
  await pickup(page, 'a');
  await over(page, 'b');
  await expect(row(page, 'bc')).toBeVisible();
  await over(page, 'bc');
  await page.mouse.up();
  await expect(page.locator('.folderDragError')).toBeVisible();
  await expect(row(page, 'b')).toHaveAttribute('aria-expanded', 'false');
  state.fail(false);
  await pickup(page, 'a');
  await over(page, 'b');
  await expect(row(page, 'bc')).toBeVisible();
  await over(page, 'bc');
  await page.mouse.up();
  await expect.poll(() => state.writes.length).toBe(2);
  expect(state.writes[1].body).toMatchObject({ parent_id: 'bc' });
  await expect(row(page, 'bc')).toHaveAttribute('aria-expanded', 'true');
});
test('touch can hold a folder row and move it into a nested destination', async ({ page }) => {
  const state = await install(page, 'he');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const box = await row(page, 'a').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box!.x + 45, y: box!.y + box!.height / 2 }],
  });
  await expect(row(page, 'a').locator('..')).toHaveAttribute('data-dragging', 'true');
  const parent = await row(page, 'b').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: parent!.x + 45, y: parent!.y + parent!.height / 2 }],
  });
  await expect(row(page, 'bc')).toBeVisible();
  const target = await row(page, 'bc').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: target!.x + 45, y: target!.y + target!.height / 2 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => state.writes.length).toBe(1);
  expect(state.writes[0].body).toMatchObject({ parent_id: 'bc' });
});
test('a folder removed by another tab while held cannot submit a stale drop', async ({ page }) => {
  const state = await install(page);
  await row(page, 'a').click();
  await pickup(page, 'ac');
  await state.remove('ac');
  await expect(row(page, 'ac')).toHaveCount(0);
  await over(page, 'b');
  await page.mouse.up();
  expect(state.writes).toHaveLength(0);
});
