import { expect, test } from '../../../../coverage/fixture';
import { showCandidate, snapshot } from '../../support/control-snapshot';
import { installAuditEngine, checkAccessibility } from '../../accessibility/audit/check';

test.use({ bypassCSP: true });
for (const [language, appearance, width] of [['en', 'light', 1280], ['he', 'dark', 390]] as const) {
  test(`message design accessibility in ${language} ${appearance}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 800 });
    await showCandidate(page, snapshot('stopped', null), { language, appearance });
    await expect(page.locator('.writingDesk textarea')).toBeVisible();
    await page.goto('/#/design/message-actions');
    await expect(page.locator('.messageDesign')).toBeVisible();
    await installAuditEngine(page);
    await checkAccessibility(page, 'message-design', info);
    const option = page.locator('.designOption').last();
    await option.locator('.designMessage').hover();
    await option.locator('[data-demo-edit]').click();
    await checkAccessibility(page, 'message-design-editing', info);
  });
}
