import { expect, test } from '../../../../../coverage/fixture';
import { showCandidate, snapshot } from '../../../support/control-snapshot';

test('a running Hebrew response keeps mixed tool decisions in order on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const chat = snapshot('running', null);
  const progress = ['בודק זמינות', 'מכין תוצאות נוספות מבדיקות מלאי בסניפים השונים'.repeat(3)];
  const receipts = [
    { at: 1, tool: 'reserve_book', outcome: 'rejected' },
    { at: 1, tool: 'other_operation', outcome: 'approved' },
  ];
  const candidate = { ...chat, run: { ...chat.run, progress, receipts } };
  await page.route('**/v1/threads/*/events?*', () => {});
  await showCandidate(page, candidate, { language: 'he', appearance: 'dark' });

  const toggle = page.locator('.activityToggle');
  await expect(toggle).toContainText('פעולת הכלי נדחתה');
  await expect(toggle).toContainText(progress[1]);
  const fits = await toggle.evaluate(el => {
    const { left, right } = el.getBoundingClientRect();
    return left >= 0 && right <= window.innerWidth && el.scrollWidth <= el.clientWidth + 1;
  });
  expect(fits).toBe(true);
  await toggle.click();
  const rows = page.locator('.timeline li');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText('פעולת הכלי נדחתה');
  await expect(rows.nth(2)).toContainText('other operation');
});

test('a receipt-only response stays with its original prompt after steering and reload', async ({ page }) => {
  const chat = snapshot('running', null);
  const candidate = {
    ...chat,
    messages: [
      { id: 'first', role: 'user', content: 'Reserve a copy' },
      { id: 'review', role: 'assistant', content: '', receipts: [{ at: 0, outcome: 'rejected', tool: 'reserve_book' }] },
      { id: 'followup', role: 'user', content: 'Look up a different branch' },
    ],
  };
  await page.route('**/v1/threads/*/events?*', () => {});
  await showCandidate(page, candidate);
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    const turns = page.locator('.assistantResponse');
    await expect(turns).toHaveCount(2);
    const first = turns.first();
    await expect(first.locator('.answer')).toHaveCount(0);
    await first.getByRole('button', { name: /Tool action rejected/ }).click();
    await expect(first.locator('.activityDecision')).toContainText('Request a reservation');
    await expect(turns.last().locator('.activityDecision, .activityToggle')).toHaveCount(0);
  }
});
