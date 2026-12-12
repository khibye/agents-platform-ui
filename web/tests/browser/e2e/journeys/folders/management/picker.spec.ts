import { expect, test } from '../../../../../coverage/fixture';
import { install, names, option, row } from './fixture';
for (const language of ['en', 'he'])
  test(`chat destination browsing waits for explicit confirmation (${language})`, async ({ page }) => {
    const state = await install(page, language);
    await page.locator('.historyItem .conversationMenu').click();
    await page
      .getByRole('menuitem', {
        name: language === 'en' ? 'Move to folder' : 'העברה לתיקייה',
        exact: true,
      })
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: names.b, exact: true }).click();
    const child = dialog.getByRole('button', { name: names.b + ' / ' + names.bc, exact: true });
    await expect(child).toBeVisible();
    expect(state.writes).toHaveLength(0);
    await child.click();
    expect(state.writes).toHaveLength(0);
    await dialog.getByRole('textbox').fill(names.b + '/' + names.bc);
    await dialog.getByRole('textbox').press('Enter');
    expect(state.writes).toHaveLength(0);
    const release = state.pause();
    await dialog
      .getByRole('button', { name: language === 'en' ? 'Move' : 'העברה', exact: true })
      .click();
    await expect(dialog.locator('[data-mutation-pending]')).toBeVisible();
    await expect(dialog.locator('.panelTitle .ico')).toBeDisabled();
    await expect.poll(() => state.writes.length).toBe(1);
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 5);
    await expect(dialog).toBeVisible();
    expect(state.writes).toHaveLength(1);
    release();
    await expect(dialog).toBeHidden();
    expect(state.writes[0].body).toMatchObject({ folder_id: 'bc' });
  });
for (const language of ['en', 'he'])
  test(`folder move shares the browser and delete uses a guarded modal (${language})`, async ({
    page,
  }) => {
    const state = await install(page, language);
    await option(page, 'a', language === 'en' ? 'Move folder' : 'העברת תיקייה');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: names.a, exact: true })).toHaveCount(0);
    await expect(
      dialog.getByRole('button', { name: names.a + ' / ' + names.ac, exact: true }),
    ).toHaveCount(0);
    await dialog.getByRole('button', { name: names.b, exact: true }).click();
    await dialog.getByRole('button', { name: names.b + ' / ' + names.bc, exact: true }).click();
    expect(state.writes).toHaveLength(0);
    await dialog
      .getByRole('button', { name: language === 'en' ? 'Move' : 'העברה', exact: true })
      .click();
    await expect(dialog).toBeHidden();
    expect(state.writes[0].body).toMatchObject({ parent_id: 'bc' });
    await row(page, 'b').click();
    await row(page, 'bc').click();
    await option(page, 'a', language === 'en' ? 'Delete folder' : 'מחיקת תיקייה');
    const confirmation = page.getByRole('dialog');
    const cancel = confirmation.getByRole('button', {
      name: language === 'en' ? 'Cancel' : 'ביטול',
      exact: true,
    });
    await expect(cancel).toBeFocused();
    const release = state.pause();
    await confirmation
      .getByRole('button', { name: language === 'en' ? 'Delete folder' : 'מחיקת תיקייה', exact: true })
      .click();
    await expect(confirmation.locator('.panelTitle .ico')).toBeDisabled();
    await expect.poll(() => state.writes.length).toBe(2);
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 5);
    await expect(confirmation).toBeVisible();
    release();
    await expect(confirmation).toBeHidden();
    await expect(row(page, 'a')).toHaveCount(0);
    await expect(row(page, 'ac')).toBeVisible();
  });

test('folder dialog restores focus and respects composition Escape', async ({ page }) => {
  const state = await install(page);
  const trigger = row(page, 'a').locator('..').locator('.conversationMenu');
  for (const action of ['Move folder', 'Delete folder']) {
    await trigger.press('Enter');
    await page.getByRole('menuitem', { name: action, exact: true }).press('Enter');
    const dialog = page.getByRole('dialog');
    const initial =
      action === 'Move folder'
        ? dialog.getByRole('heading')
        : dialog.getByRole('button', { name: 'Cancel' });
    await expect(initial).toBeFocused();
    for (const composition of [{ isComposing: true }, { keyCode: 229 }]) {
      await initial.dispatchEvent('keydown', { key: 'Escape', ...composition });
      await expect(initial).toBeFocused();
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }
  expect(state.writes).toHaveLength(0);
});

test('a filtered selection stays named and becomes unavailable when removed', async ({ page }) => {
  const state = await install(page);
  await option(page, 'a', 'Move folder');
  const dialog = page.getByRole('dialog');
  const path = names.b + ' / ' + names.bc;
  await dialog.getByRole('button', { name: names.b, exact: true }).click();
  await dialog.getByRole('button', { name: path, exact: true }).click();
  await dialog.getByRole('button', { name: 'Collapse ' + names.b }).click();
  await expect(dialog.getByRole('status')).toContainText(path);
  await dialog.getByRole('textbox').fill('nothing matches');
  await expect(dialog.getByRole('status')).toContainText(path);
  const move = dialog.getByRole('button', { name: 'Move', exact: true });
  await expect(move).toBeEnabled();
  await state.remove('bc');
  await expect(move).toBeDisabled();
  await expect(dialog.getByRole('status')).not.toContainText(path);
  expect(state.writes).toHaveLength(0);
});

test('moving to top level ignores repeat submissions while waiting for acknowledgement', async ({
  page,
}) => {
  const state = await install(page);
  await row(page, 'a').click();
  await option(page, 'ac', 'Move folder');
  const dialog = page.getByRole('dialog');
  const move = dialog.getByRole('button', { name: 'Move', exact: true });
  await expect(move).toBeDisabled();
  await dialog.getByRole('button', { name: 'Top level' }).click();
  const release = state.pause();
  await move.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect.poll(() => state.writes.length).toBe(1);
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  await expect(dialog).toBeVisible();
  release();
  await expect(dialog).toBeHidden();
  expect(state.writes).toHaveLength(1);
  expect(state.writes[0].body).toMatchObject({ parent_id: null, revision: 0 });
  await expect(row(page, 'a')).not.toHaveAttribute('aria-expanded');
});
