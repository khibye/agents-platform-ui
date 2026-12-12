import { expect, test } from '../../../../../coverage/fixture';
import { showCandidate, snapshot } from '../../../support/control-snapshot';
import type { Locator } from '@playwright/test';

declare global { interface Window { draftResizeRecording: Promise<number[]> } }
async function resizeFrames(editor: Locator, value: string) {
  await editor.evaluate(element => {
    window.draftResizeRecording = new Promise<number[]>(resolve => {
      const samples = [element.getBoundingClientRect().height];
      element.addEventListener('input', () => {
        let remaining = 24;
        const frame = () => {
          samples.push(element.getBoundingClientRect().height);
          const feed = document.querySelector('.transcriptStage')!.getBoundingClientRect();
          const dock = document.querySelector('.dock')!.getBoundingClientRect();
          if (Math.abs(feed.bottom - dock.top) > 1) throw new Error('Composer and transcript separated during draft resizing');
          if (--remaining) requestAnimationFrame(frame);
          else resolve(samples);
        };
        requestAnimationFrame(frame);
      }, { once: true });
    });
  });
  await editor.fill(value);
  return editor.evaluate(() => window.draftResizeRecording);
}
for (const language of ['en', 'he']) for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`${language} draft growth and shrink retain ${reducedMotion} sizing after mount`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await showCandidate(page, { ...snapshot('stopped', null), queue: [] }, { language, appearance: 'light' });
    const editor = page.locator('.writingDesk textarea');
    await expect(editor).toBeVisible();
    await page.emulateMedia({ reducedMotion });
    const growth = await resizeFrames(editor, 'A line of the draft\n'.repeat(9));
    const from = growth[0], to = growth.at(-1)!;
    expect(to - from).toBeGreaterThan(100);
    const shrink = await resizeFrames(editor, '');
    expect(Math.abs(shrink.at(-1)! - from)).toBeLessThan(.5);
    for (const frames of [growth, shrink]) {
      const start = frames[0], end = frames.at(-1)!;
      const between = frames.filter(height => Math.abs(height - start) > .5 && Math.abs(height - end) > .5);
      if (reducedMotion === 'reduce') expect(between).toHaveLength(0);
      else expect(between.length).toBeGreaterThan(1);
    }
  });
}
