import { expect, test } from '../../../../coverage/fixture';
import type { Page } from '@playwright/test';
import { showCandidate, snapshot } from '../../support/control-snapshot';
import { editedThread, openEditorThread } from '../chat/editing/fixture';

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

test('switching saved chats moves the transcript through intermediate frames without moving the composer', async ({ page }) => {
  const first = { ...snapshot('stopped', null), queue: [], messages: [{ id: 'old', role: 'user', content: 'Outgoing prompt' }] };
  const second = { ...first, id: 'next-chat', title: 'Next chat', messages: [{ id: 'new', role: 'user', content: 'Incoming prompt' }] };
  await showCandidate(page, first, { language: 'en', appearance: 'light' }, 'no-preference');
  await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: { threads: [first, second] } }));
  await page.route('**/v1/threads/next-chat', route => route.fulfill({ json: second }));
  await page.reload();
  await expect(page.locator('.transcript')).toContainText('Outgoing prompt');
  const frames = await handoffFrames(page, { hash: '/chat/next-chat' });
  expect(frames.some(frame => frame.text.includes('Outgoing prompt') && frame.opacity < .98 && frame.shift < -.5)).toBe(true);
  expect(frames.some(frame => frame.text.includes('Incoming prompt') && frame.opacity < .98 && frame.shift > .5)).toBe(true);
  expect(Math.max(...frames.map(frame => frame.dock)) - Math.min(...frames.map(frame => frame.dock))).toBeLessThan(2);
  await expect(page.locator('.transcript')).toContainText('Incoming prompt');
});

async function handoffFrames(page: Page, action: { hash: string } | { button: string }) {
  return page.evaluate(async action => {
    const shell = document.querySelector('.chatPresentation')!;
    await Promise.allSettled(shell.getAnimations().map(animation => animation.finished));
    if ('hash' in action) location.hash = action.hash;
    else document.querySelector<HTMLElement>(action.button)!.click();
    return await new Promise<{ text: string; opacity: number; shift: number; dock: number; rows: { text: string; opacity: number }[] }[]>(resolve => {
      const frames: { text: string; opacity: number; shift: number; dock: number; rows: { text: string; opacity: number }[] }[] = [];
      const start = performance.now();
      function collect() {
        const pane = document.querySelector('.transcript');
        const dock = document.querySelector('.dock');
        if (pane && dock) {
          const style = getComputedStyle(pane);
          frames.push({
            text: pane.textContent ?? '',
            opacity: Number(style.opacity),
            shift: parseFloat(style.translate.split(' ').at(-1) ?? '') || 0,
            dock: dock.getBoundingClientRect().top,
            rows: [...pane.querySelectorAll('.userMessage, .assistantResponse')].map(row => ({
              text: row.textContent ?? '',
              opacity: Number(getComputedStyle(row).opacity),
            })),
          });
        }
        if (performance.now() - start < 500) requestAnimationFrame(collect);
        else resolve(frames);
      }
      requestAnimationFrame(collect);
    });
  }, action);
}

for (const hasNext of [true, false]) {
  test(`archiving animates the open chat away whether or not another remains (${hasNext})`, async ({ page }) => {
    const first = { ...snapshot('stopped', null), queue: [], messages: [{ id: 'old', role: 'user', content: 'Archived prompt' }] };
    const second = { ...first, id: 'next-chat', title: 'Next chat', messages: [{ id: 'new', role: 'user', content: 'Surviving prompt' }] };
    await showCandidate(page, first, { language: 'en', appearance: 'light' }, 'no-preference');
    await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: { threads: hasNext ? [first, second] : [first] } }));
    await page.route('**/v1/threads/next-chat', route => route.fulfill({ json: second }));
    await page.route('**/v1/threads/control-fixture', route => route.fulfill({
      json: route.request().method() === 'PATCH' ? { ...first, archived: true, metadataRevision: 1 } : first,
    }));
    await page.reload();
    await page.locator('.pinnedChatTitle').getByRole('button', { name: 'Chat options' }).click();
    await page.getByRole('menuitem', { name: 'Archive chat' }).evaluate(button => { button.id = 'archive-motion-test'; });
    const frames = await handoffFrames(page, { button: '#archive-motion-test' });
    expect(frames.some(frame => frame.text.includes('Archived prompt') && frame.opacity < .98 && frame.shift < -.5)).toBe(true);
    if (hasNext) {
      expect(frames.some(frame => frame.text.includes('Surviving prompt') && frame.opacity < .98 && frame.shift > .5)).toBe(true);
      await expect(page.locator('.transcript')).toContainText('Surviving prompt');
    } else {
      await expect(page).toHaveURL(/#\/workspace$/);
      await expect(page.locator('.transcript')).toHaveCount(0);
    }
  });
}

test('an acknowledged message edit moves the old reply away and preserves the composer draft', async ({ page }) => {
  const thread = await openEditorThread(page);
  const messagePage = { generation: 0, total: 2 };
  await page.route('**/v1/threads/control-fixture', route => route.fulfill({
    json: { ...thread, message_page: messagePage },
  }));
  await page.reload();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const composer = page.locator('.writingDesk textarea');
  await composer.fill('The unsent follow-up');
  await page.getByRole('button', { name: 'Edit message', exact: true }).click();
  await page.getByRole('textbox', { name: 'Edit your message', exact: true }).fill('Regenerated prompt');
  await page.route('**/v1/threads/control-fixture/messages/prompt/edit', route => route.fulfill({
    json: { ...editedThread(thread, 'Regenerated prompt'), message_page: { generation: 1, total: 1 } },
  }));
  await page.getByRole('button', { name: 'Save and regenerate', exact: true }).evaluate(button => { button.id = 'save-motion-test'; });
  const frames = await handoffFrames(page, { button: '#save-motion-test' });
  expect(frames.length).toBeGreaterThan(8);
  expect(frames.every(frame => frame.opacity === 1 && Math.abs(frame.shift) < 0.5)).toBe(true);
  expect(frames.some(frame => frame.rows.some(row => row.text.includes('The original answer.') && row.opacity < .98))).toBe(true);
  expect(frames.some(frame => frame.rows.some(row => row.text.includes('Regenerated prompt') && row.opacity >= .35 && row.opacity < .98))).toBe(true);
  await expect(composer).toHaveValue('The unsent follow-up');
  await expect(composer).toBeFocused();
});
