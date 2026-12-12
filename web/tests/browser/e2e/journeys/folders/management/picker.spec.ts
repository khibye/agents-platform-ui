import { expect, test } from '../../../../../coverage/fixture';
import { Workspace } from '../../../support/workspace';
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
    expect((await dialog.boundingBox())!.width).toBeGreaterThan(450);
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
    await expect(cancel).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const remove = confirmation.getByRole('button', {
      name: language === 'en' ? 'Delete folder' : 'מחיקת תיקייה',
      exact: true,
    });
    await expect(remove).toHaveCSS('border-radius', '6px');
    const release = state.pause();
    await remove.click();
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

for (const [language, title, recursive, confirm, count] of [
  ['en', 'Delete folder', 'Delete all contents', 'Delete everything', '2 folders · 1 chat'],
  ['he', 'מחיקת תיקייה', 'מחיקת כל התוכן', 'מחיקת הכול', 'שתי תיקיות · צ׳אט אחד'],
] as const)
  test(`recursive folder deletion previews the scope and stays in Chats (${language})`, async ({ page }) => {
    const keepChats = language === 'en';
    const state = await install(page, language, 'ac', keepChats);
    await option(page, 'a', title);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const desktop = await dialog.boundingBox();
    expect(desktop!.width).toBeGreaterThan(450);
    await page.setViewportSize({ width: 320, height: 680 });
    await expect(dialog.getByRole('button', { name: title, exact: true })).toBeEnabled();
    const compact = await dialog.boundingBox();
    const cancel = await dialog.locator('[data-cancel]').boundingBox();
    const mode = dialog.getByRole('radio', { name: recursive, exact: true });
    await expect(mode).toHaveCSS('width', '16px');
    await mode.check();
    await expect(dialog.getByRole('status')).toContainText(count);
    expect(await dialog.boundingBox()).toEqual(compact);
    expect(await dialog.locator('[data-cancel]').boundingBox()).toEqual(cancel);
    await expect(dialog).toBeInViewport({ ratio: 1 });
    const remove = dialog.getByRole('button', { name: confirm, exact: true });
    await expect(remove).toBeInViewport({ ratio: 1 });
    expect((await remove.boundingBox())?.y).toBe((await dialog.locator('[data-cancel]').boundingBox())?.y);
    expect(state.writes).toHaveLength(0);
    state.fail(true);
    await remove.click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await expect.poll(state.previewCalls).toBe(2);
    expect(state.writes[0].query.get('scope')).toBe('scope-1');
    state.fail(false);
    await remove.click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(keepChats ? /#\/chat\/surviving-chat$/ : /#\/workspace\?history=1$/);
    await expect(page.locator('aside.sidebar')).toBeVisible();
    expect(state.writes[1].query.get('recursive')).toBe('true');
    expect(state.writes[1].query.get('scope')).toBe('scope-2');
  });

test('switching folder options animates only the detail and keeps the frame steady', async ({ page }) => {
  const state = await install(page);
  const requested = Promise.withResolvers<void>();
  const reply = Promise.withResolvers<void>();
  await page.route('**/v1/folders/*/delete-preview?*', async (route) => {
    requested.resolve();
    await reply.promise;
    await route.fallback();
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await option(page, 'a', 'Delete folder');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const frame = await dialog.boundingBox();
  const cancel = dialog.getByRole('button', { name: 'Cancel' });
  const footer = await cancel.boundingBox();
  try {
    await dialog.getByRole('radio', { name: 'Delete all contents' }).check();
    await requested.promise;
    await expect(dialog.getByRole('status')).toHaveText('Checking folder contents…');
    expect(await dialog.boundingBox()).toEqual(frame);
    expect(await cancel.boundingBox()).toEqual(footer);
  } finally {
    reply.resolve();
  }
  await expect(dialog.getByRole('status')).toHaveText('2 folders · 1 chat');
  await expect(dialog.locator('.folderDeletionStatus')).toHaveCSS('animation-name', 'folderDeletionDetail');
  expect(await dialog.boundingBox()).toEqual(frame);
  expect(await cancel.boundingBox()).toEqual(footer);
  await dialog.getByRole('radio', { name: 'Keep chats and subfolders' }).check();
  await expect(dialog.locator('.folderDeletionLabel > [data-active="true"]'))
    .toHaveCSS('animation-name', 'folderDeletionDetail');
  expect(await dialog.boundingBox()).toEqual(frame);
  expect(await cancel.boundingBox()).toEqual(footer);
  expect(state.writes).toHaveLength(0);
});

test('the service removes a confirmed folder tree and its saved chat together', async ({ page }) => {
  const workspace = new Workspace(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await workspace.open();
  await workspace.newConversation();
  const prompt = 'Check availability for Piranesi at Central branch';
  await workspace.send(prompt);
  await expect(workspace.primaryEvidence).toBeVisible();
  const sidebar = page.locator('aside.sidebar');
  const root = 'Recursive deletion test';
  const child = 'Nested saved chat';
  const input = sidebar.getByRole('textbox', { name: 'Folder name', exact: true });
  await sidebar.getByRole('button', { name: 'New folder', exact: true }).click();
  await input.fill(root);
  await input.press('Enter');
  const parent = sidebar.getByRole('button', { name: root, exact: true });
  const parentRow = parent.locator('..');
  await parentRow.locator('.conversationMenu').click();
  await page.getByRole('menuitem', { name: 'New subfolder', exact: true }).click();
  await input.fill(child);
  await input.press('Enter');
  const chat = sidebar.locator('.historyItem').filter({ hasText: prompt });
  await chat.locator('.conversationMenu').click();
  await page.getByRole('menuitem', { name: 'Move to folder', exact: true }).click();
  const move = page.getByRole('dialog');
  await move.getByRole('button', { name: root, exact: true }).click();
  await move.getByRole('button', { name: root + ' / ' + child, exact: true }).click();
  await move.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(move).toBeHidden();
  await parentRow.locator('.conversationMenu').click();
  await page.getByRole('menuitem', { name: 'Delete folder', exact: true }).click();
  const deletion = page.getByRole('dialog');
  await deletion.getByRole('radio', { name: 'Delete all contents', exact: true }).check();
  await expect(deletion.getByRole('status')).toHaveText('2 folders · 1 chat');
  await deletion.getByRole('button', { name: 'Delete everything', exact: true }).click();
  await expect(page).toHaveURL(/#\/workspace\?history=1$/);
  await expect(sidebar).toBeVisible();
  await expect(parent).toHaveCount(0);
  await expect(chat).toHaveCount(0);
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
