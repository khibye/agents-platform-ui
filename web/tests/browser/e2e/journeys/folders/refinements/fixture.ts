import type { Page } from '@playwright/test';
export const longName = 'Research plans and reference materials for the coming organizational review';
export async function install(page: Page, language = 'en') {
  let thread = { id: 'folder-refine', title: 'A saved chat with a long descriptive title for the coming review', agent_id: 'bookstore', folder_id: null as string | null, last_message_at: 1764162000000, messages: [], queue: [], queue_revision: 0, cursor: 0, revision: 0 };
  const folders = [{ id: 'research', name: longName, parent_id: null, revision: 0 }, { id: 'plans', name: 'Plans', parent_id: 'research', revision: 0 }, { id: 'reading', name: 'Reading', parent_id: null, revision: 0 }];
  const writes: object[] = [];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/v1/preferences', route => route.fulfill({ json: { language, appearance: language === 'he' ? 'dark' : 'light', revision: 0 } }));
  await page.route(url => url.pathname === '/v1/threads', route => route.fulfill({ json: { threads: [thread], folders } }));
  await page.route('**/v1/threads/folder-refine', async route => {
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON(); writes.push(body);
      thread = { ...thread, folder_id: body.folder_id, revision: thread.revision + 1 };
    }
    return route.fulfill({ json: thread });
  });
  await page.goto('/#/chat/folder-refine');
  return { writes, folders };
}
