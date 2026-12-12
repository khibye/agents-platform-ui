import { expect, type Page } from '@playwright/test';
export const names = {
  a: 'A Research',
  ac: 'Research child',
  b: 'B Library',
  bc: 'Nested collection with a long descriptive folder name',
};
export async function install(page: Page, language = 'en', initialFolder: string | null = null, keepChats = false) {
  let folders = [
    { id: 'a', name: names.a, parent_id: null as string | null, revision: 0 },
    { id: 'ac', name: names.ac, parent_id: 'a', revision: 0 },
    { id: 'b', name: names.b, parent_id: null, revision: 0 },
    { id: 'bc', name: names.bc, parent_id: 'b', revision: 0 },
  ];
  let chat = {
    id: 'managed-chat',
    title: 'Managed saved chat',
    agent_id: 'bookstore',
    folder_id: initialFolder,
    last_message_at: 1764162000000,
    messages: [],
    queue: [],
    queue_revision: 0,
    cursor: 0,
    revision: 0,
  };
  const otherChats = keepChats ? [
    { ...chat, id: 'archived-chat', title: 'Archived chat', archived: true, folder_id: null, last_message_at: chat.last_message_at + 1 },
    { ...chat, id: 'surviving-chat', title: 'Surviving chat', folder_id: 'b', last_message_at: chat.last_message_at - 1 },
  ] : [];
  const writes: { method: string; id: string; body: any; query: URLSearchParams }[] = [];
  let chatPresent = true;
  let previewCalls = 0;
  let hold: Promise<void> | null = null,
    fail = false;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/v1/preferences', (route) =>
    route.fulfill({
      json: { language, appearance: language === 'he' ? 'dark' : 'light', revision: 0 },
    }),
  );
  await page.route(
    (url) => url.pathname === '/v1/threads',
    (route) => route.fulfill({ json: { threads: [...(chatPresent ? [chat] : []), ...otherChats], folders } }),
  );
  await page.route('**/v1/threads/surviving-chat', (route) =>
    route.fulfill({ json: otherChats.find((item) => item.id === 'surviving-chat') }),
  );
  await page.route('**/v1/folders/*/delete-preview?*', (route) =>
    route.fulfill({ json: { scope: 'scope-' + ++previewCalls, folders: 2, chats: 1 } }),
  );
  await page.route(/\/v1\/(folders\/[^/?]+|threads\/managed-chat)(\?.*)?$/, async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      id = url.pathname.split('/').at(-1)!;
    if (request.method() === 'GET') return chatPresent
      ? route.fulfill({ json: chat })
      : route.fulfill({ status: 404, json: { detail: 'Not found' } });
    const body = request.method() === 'DELETE' ? {} : request.postDataJSON();
    writes.push({ method: request.method(), id, body, query: url.searchParams });
    if (hold) await hold;
    if (fail) return route.fulfill({ status: 409, json: { detail: 'Conflict' } });
    if (id === chat.id) chat = { ...chat, folder_id: body.folder_id, revision: chat.revision + 1 };
    else if (request.method() === 'DELETE' && url.searchParams.get('recursive') === 'true') {
      const removed = new Set([id]);
      for (const folder of folders) if (folder.parent_id && removed.has(folder.parent_id)) removed.add(folder.id);
      folders = folders.filter((folder) => !removed.has(folder.id));
      const removedChat = chat.folder_id && removed.has(chat.folder_id);
      if (removedChat) chatPresent = false;
      return route.fulfill({ json: { deleted_chat_ids: removedChat ? [chat.id] : [], deleted_folder_ids: [...removed] } });
    } else if (request.method() === 'DELETE') {
      const source = folders.find((item) => item.id === id)!;
      folders = folders
        .filter((item) => item.id !== id)
        .map((item) =>
          item.parent_id === id
            ? { ...item, parent_id: source.parent_id, revision: item.revision + 1 }
            : item,
        );
    } else
      folders = folders.map((item) =>
        item.id === id ? { ...item, ...body, revision: item.revision + 1 } : item,
      );
    return route.fulfill({
      json: id === chat.id ? chat : (folders.find((item) => item.id === id) ?? { deleted: id }),
    });
  });
  await page.goto('/#/chat/managed-chat');
  await expect(page.locator('.historyItem .thread')).toBeVisible();
  return {
    writes,
    previewCalls: () => previewCalls,
    fail: (value: boolean) => {
      fail = value;
    },
    pause: () => {
      const pending = Promise.withResolvers<void>();
      hold = pending.promise;
      return pending.resolve;
    },
    remove: async (id: string) => {
      folders = folders.filter((item) => item.id !== id);
      await page.evaluate(() => {
        const channel = new BroadcastChannel('tact:folder-changes');
        channel.postMessage('refresh');
        channel.close();
      });
    },
  };
}
export const row = (page: Page, id: string) => page.locator(`.folderToggle[data-folder-id="${id}"]`);
export async function option(page: Page, id: string, action: string) {
  await row(page, id).locator('..').locator('.conversationMenu').click();
  await page.getByRole('menuitem', { name: action, exact: true }).click();
}
export async function pickup(page: Page, id: string) {
  const box = await row(page, id).boundingBox();
  await page.mouse.move(box!.x + 45, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + 53, box!.y + box!.height / 2);
}
export async function over(page: Page, id: string) {
  const box = await row(page, id).boundingBox();
  await page.mouse.move(box!.x + 45, box!.y + box!.height / 2, { steps: 5 });
}
