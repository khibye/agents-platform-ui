import { expect, test } from '../../../../../coverage/fixture';

test('Conversations opens existing folders when there are no active chats', async ({ page }) => {
  await page.route('**/v1/preferences', route =>
    route.fulfill({ json: { language: 'en', appearance: 'light', revision: 0 } }));
  await page.route(url => url.pathname === '/v1/threads', route =>
    route.fulfill({ json: {
      threads: [],
      folders: [{ id: 'reading', name: 'Reading group', parent_id: null, revision: 0 }],
    } }));
  await page.goto('/');
  const pages = page.getByRole('navigation', { name: 'Pages', exact: true });
  await pages.getByRole('link', { name: 'Conversations' }).click();
  await expect(page).toHaveURL(/#\/conversations$/);
  await expect(page.getByRole('heading', { name: 'Conversations', exact: true })).toBeVisible();
  await expect(page.getByText('Reading group', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Reading group', { exact: true })).toBeVisible();
});
