import { expect, test } from '../../../../../../coverage/fixture';

test.use({ launchOptions: {
  executablePath: process.env.TACT_CHROMIUM ?? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  ignoreDefaultArgs: ['--hide-scrollbars'],
} });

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
  const result = page.getByRole('region', { name: 'Folders', exact: true })
    .getByRole('button', { name: 'Reading', exact: true });
  await expect(result).toHaveAccessibleDescription('In Projects');
  await result.click();
  await expect(page).toHaveURL(/workspace\?history=1$/);
  const sidebar = page.locator('.sidebar');
  await expect(sidebar.getByRole('textbox', { name: 'Search', exact: true })).toHaveCount(0);
  await expect(sidebar.getByRole('button', { name: 'Projects', exact: true })).toHaveAttribute('aria-expanded', 'true');
  await expect(sidebar.getByRole('button', { name: 'Reading', exact: true })).toBeVisible();
});

test.describe('Workspace search with classic scrollbars', () => {
  test('opening the agent directory keeps the Workspace background in place', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/v1/preferences', route => route.fulfill({
      json: { language: 'en', appearance: 'dark', revision: 0 },
    }));
    await page.goto('/');
    const open = page.getByRole('button', { name: /^Start a chat/ });
    await expect(open).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const geometry = () => page.locator('.globalbar, .workspaceOverview h1, .modeChoices')
      .evaluateAll(elements => elements.map(element => element.getBoundingClientRect().toJSON()));
    const before = await geometry();
    await open.click();
    await expect(page.getByRole('dialog', { name: 'Chaser directory' })).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-scroll-locked', '1');
    expect(await geometry()).toEqual(before);
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    expect(await geometry()).toEqual(before);
  });

  for (const [language, label, width] of [
    ['en', 'Search', 1024],
    ['he', 'חיפוש', 1024],
    ['en', 'Search', 320],
    ['he', 'חיפוש', 320],
  ] as const) {
    test(`keeps controls and rows aligned through changing result counts (${language}, ${width}px)`, async ({ page }) => {
      // Leave room for the used-agent tray so the result count still crosses the scroll threshold.
      await page.setViewportSize({ width, height: width === 320 ? 1000 : 800 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.route('**/v1/preferences', route => route.fulfill({
        json: { language, appearance: 'dark', revision: 0 },
      }));
      await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: {
        threads: [{
          id: 'notes', title: 'Shelf notes', agent_id: 'bookstore',
          last_message_at: 1764162000000, messages: [], queue: [],
          queue_revision: 0, cursor: 0, run: null,
        }],
        folders: Array.from({ length: 24 }, (_, index) => {
          const id = String(index + 1).padStart(2, '0');
          return { id, name: `Shelf ${id}`, parent_id: null, revision: 0 };
        }),
      } }));
      await page.goto('/');
      const canvas = page.locator('.homeShell .work');
      const overflow = () => canvas.evaluate(node => node.scrollHeight - node.clientHeight);
      const row = page.locator('.recentWork .resumeRow');
      await expect(row).toHaveCount(1);
      await page.evaluate(async () => { await document.fonts.ready; });
      const rowBounds = await row.boundingBox();
      await page.getByRole('button', { name: label, exact: true }).click();
      const input = page.getByRole('textbox', { name: label, exact: true });
      const stableLayout = () => page.evaluate(() => {
        const selectors = ['.globalbar', '.homeShell .work', '.workspaceOverview h1', '.modeChoices', '.resumeHeading', '.localSearch'];
        return selectors.map(selector => {
          const { x, y, width, height } = document.querySelector(selector)!.getBoundingClientRect();
          return { x, y, width, height };
        });
      });
      const original = await stableLayout();
      expect(await overflow()).toBe(0);
      await input.fill('Shelf');
      await expect(row).toHaveCount(25);
      expect(await overflow()).toBeGreaterThan(0);
      expect(await canvas.evaluate(node => node.offsetWidth - node.clientWidth)).toBeGreaterThan(0);
      expect(await page.evaluate(() => document.documentElement.scrollHeight === innerHeight)).toBe(true);
      expect(await stableLayout()).toEqual(original);
      expect(await row.first().boundingBox()).toMatchObject({ x: rowBounds!.x, width: rowBounds!.width });
      await input.fill('Shelf 01');
      await expect(row).toHaveCount(1);
      expect(await overflow()).toBe(0);
      expect(await stableLayout()).toEqual(original);
      await input.fill('No matching rows');
      await expect(row).toHaveCount(0);
      expect(await stableLayout()).toEqual(original);
      await input.press('Escape');
      await expect(page.locator('.workspaceSearchResults')).toHaveCount(0);
      expect(await row.boundingBox()).toEqual(rowBounds);
    });
  }
});

for (const [language, search, results, foldersLabel, chatsLabel, inFolder] of [
  ['en', 'Search', 'Search results', 'Folders', 'Chats', 'In'],
  ['he', 'חיפוש', 'תוצאות חיפוש', 'תיקיות', "צ'אטים", 'בתיקייה'],
] as const) {
  test(`Workspace groups folder and chat matches and shows their locations (${language})`, async ({ page }) => {
    await page.setViewportSize({ width: language === 'he' ? 390 : 1280, height: 820 });
    await page.route('**/v1/preferences', route => route.fulfill({
      json: { language, appearance: 'dark', revision: 0 },
    }));
    const longParent = 'Shared ancestor with a long folder name '.repeat(3).trim();
    const folders = [
      { id: 'projects', name: 'Projects', parent_id: null, revision: 0 },
      { id: 'reference', name: 'Reference', parent_id: null, revision: 0 },
      { id: 'project-reading', name: 'Reading', parent_id: 'projects', revision: 0 },
      { id: 'reference-reading', name: 'Reading', parent_id: 'reference', revision: 0 },
      { id: 'archive', name: 'Archive', parent_id: 'reference-reading', revision: 0 },
      { id: 'quarters', name: 'Q1/Q2', parent_id: null, revision: 0 },
      { id: 'long-parent', name: longParent, parent_id: null, revision: 0 },
      { id: 'north', name: 'North', parent_id: 'long-parent', revision: 0 },
      { id: 'south', name: 'South', parent_id: 'long-parent', revision: 0 },
      { id: 'north-match', name: 'Deep match', parent_id: 'north', revision: 0 },
      { id: 'south-match', name: 'Deep match', parent_id: 'south', revision: 0 },
    ];
    const threads = [{
      id: 'notes', title: 'Reading notes', folder_id: 'reference-reading',
      agent_id: 'bookstore', last_message_at: 1764162000000,
      messages: [], queue: [], queue_revision: 0, cursor: 0, run: null,
    }];
    await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: { folders, threads } }));
    await page.goto('/');
    await page.getByRole('button', { name: search, exact: true }).click();
    const input = page.getByRole('textbox', { name: search, exact: true });
    await input.fill('Reading');
    await expect(page.getByRole('heading', { name: results, exact: true })).toBeVisible();
    const foldersGroup = page.getByRole('region', { name: foldersLabel, exact: true });
    const chatsGroup = page.getByRole('region', { name: chatsLabel, exact: true });
    const matches = foldersGroup.getByRole('button', { name: 'Reading', exact: true });
    await expect(matches).toHaveCount(2);
    await expect(matches.nth(0)).toHaveAccessibleDescription(`${inFolder} Projects`);
    await expect(matches.nth(1)).toHaveAccessibleDescription(`${inFolder} Reference`);
    await expect(foldersGroup.getByRole('button')).toHaveCount(2);
    await expect(matches.first().locator('.listTitle')).toHaveCSS('text-align', language === 'he' ? 'right' : 'left');
    await matches.first().hover();
    await expect(matches.first()).toHaveCSS('border-top-left-radius', '7px');
    await expect(matches.first()).toHaveCSS('background-color', /\/ 0\.[45]\d*\)$/);
    const resultTitle = await matches.first().locator('.listTitle').boundingBox();
    const resultLocation = await matches.first().locator('small').boundingBox();
    expect(resultLocation!.y).toBeGreaterThanOrEqual(resultTitle!.y + resultTitle!.height);
    await expect(chatsGroup.getByRole('button', { name: 'Reading notes', exact: true }))
      .toHaveAccessibleDescription(`${inFolder} Reference / Reading`);
    expect(await page.locator('html').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    for (const query of ['Reference/Reading', 'Reference / Reading']) {
      await input.fill(query);
      await expect(foldersGroup.getByRole('button')).toHaveCount(1);
      await expect(matches.first()).toHaveAccessibleDescription(`${inFolder} Reference`);
    }
    await input.fill('Q1/Q2');
    await expect(foldersGroup.getByRole('button', { name: 'Q1/Q2', exact: true })).toBeVisible();
    await input.fill('Deep match');
    const deep = foldersGroup.getByRole('button', { name: 'Deep match', exact: true });
    await expect(deep).toHaveCount(2);
    for (const [index, parent] of ['North', 'South'].entries()) {
      const location = deep.nth(index).locator('small');
      await expect(location).toHaveText(`${inFolder} ${longParent} / ${parent}`);
      expect(await location.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(
        await location.evaluate(el => el.clientWidth),
      );
    }
    await input.press('Escape');
    await expect(page.locator('.workspaceSearchResults')).toHaveCount(0);
    await expect(page.getByRole('button', { name: search, exact: true })).toBeFocused();
  });
}
