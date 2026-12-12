import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export async function fixture(page: Page, count = 0, initialFolder: string | null = null, extraChats = 0) {
  let thread = { id: 'drag-chat', title: 'Move this conversation', agent_id: 'bookstore', folder_id: initialFolder, last_message_at: 1764162000000, messages: [], queue: [], queue_revision: 0, cursor: 0, revision: 0 };
  const folders = [{ id: 'parent', name: 'A Parent', parent_id: null, revision: 0 }, { id: 'child', name: 'Child', parent_id: 'parent', revision: 0 }, ...Array.from({ length: count }, (_, index) => ({ id: 'folder-' + index, name: 'Folder ' + String(index).padStart(2, '0'), parent_id: null, revision: 0 }))];
  const writes: object[] = [];
  let fail = false;
  let hold: Promise<void> | null = null;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/v1/preferences', route => route.fulfill({ json: { language: 'en', appearance: 'light', revision: 0 } }));
  await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: { threads: [thread, ...Array.from({ length: extraChats }, (_, index) => ({ ...thread, id: 'other-' + index, title: 'Other chat ' + index }))], folders } }));
  await page.route('**/v1/threads/drag-chat', async route => {
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON();
      writes.push(body);
      if (hold) await hold;
      if (fail) return route.fulfill({ status: 503, json: { detail: 'Try again' } });
      thread = { ...thread, folder_id: body.folder_id, revision: thread.revision + 1 };
    }
    return route.fulfill({ json: thread });
  });
  await page.goto('/#/conversations');
  const history = page.locator('aside.sidebar');
  if (initialFolder) await history.getByRole('button', { name: 'A Parent', exact: true }).click();
  await expect(history.getByRole('button', { name: thread.title, exact: true })).toBeVisible();
  return { history, writes, pause: () => { const pending = Promise.withResolvers<void>(); hold = pending.promise; return pending.resolve; }, fail: (value: boolean) => { fail = value; } };
}
export async function pickup(page: Page) {
  const source = await page.locator('.historyItem .thread').boundingBox();
  await page.mouse.move(source!.x + 40, source!.y + source!.height / 2);
  await page.mouse.down();
  await page.mouse.move(source!.x + 47, source!.y + source!.height / 2);
}
export async function over(page: Page, name: string) {
  const target = page.locator('.folderToggle').filter({ hasText: name });
  const box = await target.boundingBox();
  await page.mouse.move(box!.x + 50, box!.y + box!.height / 2, { steps: 5 });
}
