import type { Locator } from '@playwright/test';
import { expect, test } from '../../../../coverage/fixture';
import { openLongConversation } from '../../support/long-thread';
import { openResponse } from '../../visual/panels/unresolved/response';
import { install, option } from '../folders/management/fixture';

async function dismiss(surface: Locator, reduced = false) {
  await expect(surface).toBeVisible();
  await expect(surface).toHaveCSS('opacity', '1');
  const samples = await surface.evaluateHandle((node) => {
    const frames: number[] = [];
    function record() {
      if (!node.isConnected || !node.getClientRects().length) return;
      frames.push(Number(getComputedStyle(node).opacity));
      if (frames.length < 240) requestAnimationFrame(record);
    }
    requestAnimationFrame(record);
    return frames;
  });
  await surface.page().keyboard.press('Escape');
  await expect(surface).toBeHidden();
  const frames = await samples.jsonValue();
  await samples.dispose();
  expect(frames.some((opacity) => opacity > 0 && opacity < 1)).toBe(!reduced);
}

for (const reduced of [false, true]) {
  test('History, reader and Pages exits with reduced motion ' + reduced, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await openResponse(page, { language: 'he', appearance: 'dark' });
    const search = page.locator('.historyHeading .searchTrigger');
    await search.click();
    await dismiss(page.locator('.localSearch'), reduced);
    await expect(search).toBeFocused();

    const trigger = page.locator('.unresolvedTrigger');
    await trigger.click();
    await dismiss(page.locator('.readingSheet'), reduced);
    await expect(trigger).toBeFocused();

    await page.setViewportSize({ width: 390, height: 740 });
    const launcher = page.locator('.railLauncher');
    await launcher.click();
    await dismiss(page.locator('.workspaceRail'), reduced);
    await expect(launcher).toBeFocused();
  });
}

test('folder management retains the dialog through dismissal without a write', async ({ page }) => {
  const state = await install(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const action of ['Move folder', 'Delete folder']) {
    await option(page, 'a', action);
    await dismiss(page.locator('.taskDialog'));
    await expect(page.locator('.veil')).toHaveCount(0);
  }
  expect(state.writes).toHaveLength(0);
});

test('turn previews and hints finish closing before removal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openLongConversation(page);
  const marker = page.locator('.turnMarks button').last();
  await marker.focus();
  await page.keyboard.press('Home');
  await dismiss(page.locator('.turnPreview'));
  await expect(page.locator('.turnMarks button').first()).toBeFocused();
  await page.locator('.historyHeading .searchTrigger').hover();
  await dismiss(page.locator('.appHint'));
});
