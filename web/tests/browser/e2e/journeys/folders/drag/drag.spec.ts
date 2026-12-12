import { expect, test } from '../../../../../coverage/fixture';
import { fixture, pickup, over } from './fixture';

for (const destination of ['parent', 'child']) {
  test(`dropping over a chat uses the deepest visible folder body (${destination})`, async ({ page }) => {
    const state = await fixture(page, 0, null, 1, destination);
    await state.history.getByRole('button', { name: 'A Parent', exact: true }).click();
    if (destination === 'child') {
      await state.history.getByRole('button', { name: 'Child', exact: true }).click();
    }
    const target = page.locator(`[data-folder-drop="${destination}"]`);
    await pickup(page);
    await over(page, destination === 'child' ? 'Child' : 'A Parent');
    await expect(target).toHaveAttribute('data-drop-hover', 'true');
    await over(page, 'Other chat 0');
    await expect(target).toHaveAttribute('data-drop-hover', 'true');
    await expect(page.locator('[data-drop-hover]')).toHaveCount(1);
    await expect(target).toHaveCSS('outline-style', 'none');
    expect(state.writes).toHaveLength(0);
    await page.mouse.up();
    await expect.poll(() => state.writes.length).toBe(1);
    expect(state.writes[0]).toMatchObject({ folder_id: destination });
  });
}

test('a chat body in its current folder does not fall back to the parent folder', async ({ page }) => {
  const state = await fixture(page, 0, 'child', 1);
  await pickup(page);
  await over(page, 'A Parent');
  await expect(page.locator('[data-folder-drop="parent"]')).toHaveAttribute('data-drop-hover', 'true');
  await over(page, 'Other chat 0');
  await expect(page.locator('[data-drop-hover]')).toHaveCount(0);
  await page.mouse.up();
  expect(state.writes).toHaveLength(0);
});

test('drag expands a collapsed branch and moves to its subfolder on release only', async ({ page }) => {
  const state = await fixture(page);
  const before = await page.locator('.folderToggle[data-folder-id="parent"]').boundingBox();
  await pickup(page);
  await expect(page.locator('.historyItem[data-dragging]')).toBeVisible();
  const after = await page.locator('.folderToggle[data-folder-id="parent"]').boundingBox();
  expect(after!.y).toBeCloseTo(before!.y, 1);
  expect(after!.height).toBeCloseTo(before!.height, 1);
  await expect(page.locator('.folderDropRoot')).toHaveCount(0);
  await over(page, 'A Parent');
  await expect(state.history.getByRole('button', { name: 'Child', exact: true })).toBeVisible();
  await over(page, 'Child');
  expect(state.writes).toHaveLength(0);
  await expect(page.locator('.folderRow[data-drop-hover]')).toContainText('Child');
  await page.mouse.up();
  await expect.poll(() => state.writes.length).toBe(1);
  expect(state.writes[0]).toMatchObject({ folder_id: 'child' });
  await expect(page.locator('.folderBranch').filter({ has: page.locator('.folderToggle[data-folder-id="child"]') }).last()).toContainText('Move this conversation');
});
test('edge scrolling exposes later folders and Escape cancels without writing', async ({ page }) => {
  const state = await fixture(page, 35);
  await pickup(page);
  const list = page.locator('.historySectionBody').filter({ has: page.locator('.folderToggle[data-folder-id="parent"]') });
  const box = await list.boundingBox();
  await page.mouse.move(box!.x + 60, box!.y + box!.height - 20, { steps: 6 });
  await page.mouse.move(box!.x + 60, box!.y + box!.height - 3, { steps: 3 });
  await expect.poll(() => list.evaluate(element => element.scrollTop)).toBeGreaterThan(200);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(state.writes).toHaveLength(0);
  await expect(page.locator('[data-drop-hover]')).toHaveCount(0);
});
test('a rejected drop preserves membership and allows another attempt', async ({ page }) => {
  const state = await fixture(page);
  state.fail(true);
  await pickup(page);
  await over(page, 'A Parent');
  await page.mouse.up();
  await expect(page.locator('.folderDragError')).toBeVisible();
  expect(state.writes).toHaveLength(1);
  state.fail(false);
  await pickup(page);
  await over(page, 'A Parent');
  await page.mouse.up();
  await expect.poll(() => state.writes.length).toBe(2);
  expect(state.writes[1]).toMatchObject({ folder_id: 'parent' });
});
test('a filed chat can drop onto Chats without moving folder targets', async ({ page }) => {
  const state = await fixture(page, 0, 'parent');
  const folder = page.locator('.folderToggle[data-folder-id="parent"]');
  const before = await folder.boundingBox();
  await pickup(page);
  const destination = page.locator('[data-root-drop="true"]');
  await expect(destination).toBeVisible();
  const after = await folder.boundingBox();
  expect(after!.y).toBeCloseTo(before!.y, 1);
  expect(after!.height).toBeCloseTo(before!.height, 1);
  const box = await destination.boundingBox();
  await page.mouse.move(box!.x + 40, box!.y + box!.height / 2);
  await expect(destination).toHaveAttribute('data-drop-hover', 'true');
  await page.mouse.up();
  await expect.poll(() => state.writes.length).toBe(1);
  expect(state.writes[0]).toMatchObject({ folder_id: null });
});

test('row padding starts mouse drag and the options button keeps its menu', async ({ page }) => {
  const state = await fixture(page);
  await expect(page.locator('.historyDragGrip')).toHaveCount(0);
  const row = page.locator('.historyItem').first();
  await pickup(page, true);
  await expect(row).toHaveAttribute('data-dragging', 'true');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await row.locator('.conversationMenu').click();
  await expect(page.getByRole('menuitem', { name: 'Move to folder' })).toBeVisible();
  await expect(row).not.toHaveAttribute('data-dragging');
  expect(state.writes).toHaveLength(0);
});

test('hover-opened branches close again after Escape or an unrelated drop', async ({ page }) => {
  const state = await fixture(page, 1);
  const parent = page.locator('.folderToggle[data-folder-id="parent"]');
  await pickup(page);
  await over(page, 'A Parent');
  await expect(parent).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(parent).toHaveAttribute('aria-expanded', 'false');
  await pickup(page);
  await over(page, 'A Parent');
  await expect(parent).toHaveAttribute('aria-expanded', 'true');
  await over(page, 'Folder 00');
  await page.mouse.up();
  await expect.poll(() => state.writes.length).toBe(1);
  await expect(parent).toHaveAttribute('aria-expanded', 'false');
  expect(state.writes[0]).toMatchObject({ folder_id: 'folder-0' });
});

for (const motion of ['reduce', 'no-preference'] as const) test(`the moved row signals arrival only after acknowledgement (${motion})`, async ({ page }) => {
  const state = await fixture(page, 1);
  await page.emulateMedia({ reducedMotion: motion });
  const release = state.pause();
  await pickup(page);
  await over(page, 'Folder 00');
  await page.mouse.up();
  await expect(page.locator('.historyItem[data-moving]')).toBeVisible();
  await expect(page.locator('.historyItem[data-moved]')).toHaveCount(0);
  release();
  const arrival = page.locator('.historyItem[data-moved]');
  await expect(arrival).toBeVisible();
  expect(await arrival.evaluate(element => getComputedStyle(element).animationName)).toBe(motion === 'reduce' ? 'none' : 'folderChatArrived');
});
