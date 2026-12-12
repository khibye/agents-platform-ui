import { expect, test } from '../../../../../../coverage/fixture';

test('an empty folder result reveals the matching hierarchy in unfiltered History', async ({ page }) => {
  await page.route('**/v1/preferences', route => route.fulfill({
    json: { language: 'en', appearance: 'light', revision: 0 },
  }));
  await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: {
    threads: [], folders: [
      { id: 'projects', name: 'Projects', parent_id: null, revision: 0 },
      { id: 'reading', name: 'Reading', parent_id: 'projects', revision: 0 },
    ],
  } }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search', exact: true }).fill('Reading');
  await page.getByRole('button', { name: 'Projects / Reading', exact: true }).click();
  await expect(page).toHaveURL(/workspace\?history=1$/);
  const sidebar = page.locator('.sidebar');
  await expect(sidebar.getByRole('textbox', { name: 'Search', exact: true })).toHaveCount(0);
  await expect(sidebar.getByRole('button', { name: 'Projects', exact: true })).toHaveAttribute('aria-expanded', 'true');
  await expect(sidebar.getByRole('button', { name: 'Reading', exact: true })).toBeVisible();
});
