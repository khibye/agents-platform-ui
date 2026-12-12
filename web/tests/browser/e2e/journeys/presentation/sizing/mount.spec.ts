import { expect, test } from '../../../../../coverage/fixture';
import { showCandidate, snapshot } from '../../../support/control-snapshot';

declare global { interface Window { composerMountSamples: { key: string; height: number; minimum: number; y: number }[] } }
for (const language of ['en', 'he']) for (const width of [1280, 390]) {
  test(`new ${language} writer is measured before the first painted frame at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => {
      window.composerMountSamples = [];
      let editor: HTMLTextAreaElement | null = null;
      function sample() {
        const current = document.querySelector<HTMLTextAreaElement>('.writingDesk textarea');
        if (!current) return;
        editor = current;
        const surface = current.closest('.chatPresentation')!;
        window.composerMountSamples.push({ key: surface.getAttribute('data-chat-identity')!, height: current.getBoundingClientRect().height, minimum: parseFloat(getComputedStyle(current).minHeight), y: current.closest('.dock')!.getBoundingClientRect().y });
      }
      const observer = new MutationObserver(() => {
        const current = document.querySelector<HTMLTextAreaElement>('.writingDesk textarea');
        if (current && current !== editor) sample();
      });
      observer.observe(document, { subtree: true, childList: true });
      let frames = 0;
      function frame() { sample(); if (++frames < 240) requestAnimationFrame(frame); }
      requestAnimationFrame(frame);
    });
    const first = { ...snapshot('stopped', null), queue: [], messages: [{ id: 'u1', role: 'user', content: 'First chat only' }] };
    const second = { ...first, id: 'second-chat', title: 'Second chat', messages: [{ id: 'u2', role: 'user', content: 'Second chat only' }] };
    await showCandidate(page, first, { language, appearance: 'light' });
    await expect(page.locator('.writingDesk textarea')).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: { threads: [first, second] } }));
    await page.route('**/v1/threads/second-chat', route => route.fulfill({ json: second }));
    await page.reload();
    await expect(page.locator('.writingDesk textarea')).toBeVisible();
    await page.evaluate(() => { location.hash = '/chat/second-chat'; });
    await expect(page.locator('.transcript')).toContainText('Second chat only');
    await page.evaluate(() => new Promise<void>(resolve => { let n = 0; const next = () => ++n === 18 ? resolve() : requestAnimationFrame(next); requestAnimationFrame(next); }));
    const samples = await page.evaluate(() => window.composerMountSamples);
    expect(samples.length).toBeGreaterThan(4);
    expect(samples.some(sample => sample.key.startsWith('control-fixture'))).toBeTruthy();
    expect(samples.some(sample => sample.key.startsWith('second-chat'))).toBeTruthy();
    for (const sample of samples) expect(Math.abs(sample.height - sample.minimum), JSON.stringify(sample)).toBeLessThan(.5);
    expect(Math.max(...samples.map(sample => sample.y)) - Math.min(...samples.map(sample => sample.y))).toBeLessThan(2);
  });
}
