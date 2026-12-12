import { expect, test } from '../../../../coverage/fixture';
import { showCandidate, snapshot } from '../../support/control-snapshot';

for (const language of ['en', 'he']) {
  for (const partial of ['', 'A short interrupted answer.']) {
    test(`stopped label sits below agent identity in ${language} ${partial ? 'with partial' : 'before answer'}`, async ({ page }) => {
      const current = snapshot('stopped', null);
      current.queue = [];
      current.messages = [{ id: 'u', role: 'user', content: 'Check the stock' }];
      current.run.partial = partial;
      await showCandidate(page, current, { language, appearance: 'light' });
      const response = page.locator('.assistantResponse').last();
      const label = response.locator('.responseStopped');
      await expect(label).toHaveText(language === 'en' ? 'Stopped' : 'נעצר');
      const identity = await response.locator('.agent').boundingBox();
      const state = await label.boundingBox();
      expect(state!.y).toBeGreaterThanOrEqual(identity!.y + identity!.height);
      expect(await label.evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
      expect(await label.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeLessThanOrEqual(12);
    });
  }
}

test('stop requested does not claim a confirmed stop', async ({ page }) => {
  const current = { ...snapshot('running', null), messages: [{ id: 'u', role: 'user', content: 'Check stock' }] };
  current.run = { ...current.run, stop_requested: true } as typeof current.run;
  await showCandidate(page, current);
  await expect(page.locator('.writingDesk textarea')).toBeVisible();
  await expect(page.locator('.responseStopped')).toHaveCount(0);
});

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`opening a recent chat has a short entrance only when motion is allowed (${reducedMotion})`, async ({ page }) => {
    const thread = { ...snapshot('stopped', null), queue: [] };
    await showCandidate(page, thread, { language: 'en', appearance: 'dark' }, reducedMotion);
    await page.goto('/#/workspace');
    const row = page.locator('.recentWork button.resumeRow').first();
    await row.hover();
    await expect(row).toHaveCSS('border-radius', '6px');
    await expect(row).toHaveCSS('background-color', /\/ 0\.09\)$/);
    await row.click();
    const surface = page.locator('.chatPresentation');
    await expect(surface).toHaveCSS(
      'animation-name',
      reducedMotion === 'reduce' ? 'none' : 'recentChatArrive',
    );
    await expect(page.locator('.writingDesk textarea')).toBeFocused();
  });
}

for (const [reducedMotion, language, width] of [['reduce', 'en', 1280], ['no-preference', 'en', 1280], ['reduce', 'he', 390], ['no-preference', 'he', 390]] as const) {
  test(`rapid chat switches replace identity and retain composer geometry in ${language} ${reducedMotion}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const first = { ...snapshot('stopped', null), queue: [], messages: [{ id: 'u1', role: 'user', content: 'First chat only' }] };
    const second = { ...first, id: 'second-chat', title: 'Second chat', messages: [{ id: 'u2', role: 'user', content: 'Second chat only' }] };
    await showCandidate(page, first, { language, appearance: 'light' });
    await expect(page.locator('.writingDesk textarea')).toBeVisible();
    await page.emulateMedia({ reducedMotion });
    await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: { threads: [first, second] } }));
    await page.route('**/v1/threads/second-chat', route => route.fulfill({ json: second }));
    await page.reload();
    await expect(page.locator('.writingDesk textarea')).toBeVisible();
    const before = await page.locator('.dock').boundingBox();
    await page.evaluate(() => { location.hash = '/chat/second-chat'; });
    await expect(page.locator('.chatPresentation')).toHaveAttribute('data-chat-identity', /second-chat/);
    await expect(page.locator('.transcript')).toContainText('Second chat only');
    await expect(page.locator('.transcript')).not.toContainText('First chat only');
    await page.evaluate(() => { location.hash = '/chat/control-fixture'; });
    await expect(page.locator('.chatPresentation')).toHaveAttribute('data-chat-identity', /control-fixture/);
    await page.evaluate(() => { location.hash = '/chat/second-chat'; });
    await expect(page.locator('.chatPresentation')).toHaveCount(1);
    await expect(page.locator('.transcript')).toContainText('Second chat only');
    await expect(page.locator('.writingDesk textarea')).toBeFocused();
    const after = await page.locator('.dock').boundingBox();
    expect(Math.abs(after!.y - before!.y)).toBeLessThan(2);
    if (reducedMotion === 'reduce') expect(await page.locator('.chatPresentation').evaluate(element => element.getAnimations().length)).toBe(0);
  });
}
