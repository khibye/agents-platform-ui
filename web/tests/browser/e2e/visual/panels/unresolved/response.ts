import type { Page } from '@playwright/test';

const pairs = [
  [
    'Arrange delivery from the West branch',
    'Delivery windows are managed by the courier. An available copy does not guarantee a delivery time.',
  ],
  [
    'Send the receipt to the finance team',
    'The bookstore can issue a receipt, but sending it requires access to your work email.',
  ],
  [
    'Add the pickup to my calendar',
    'The calendar system holds your availability and meeting reminders.',
  ],
  [
    'Check the purchasing policy',
    "The current policy is maintained in your organization's document library.",
  ],
  ['Reconcile the expense', 'The finance system holds your expense report and cost centre.'],
  ['Notify the reading group', 'The group’s contact list is available in your messaging system.'],
  [
    'Find other editions in the library',
    'Library availability is tracked separately from the bookstore inventory.',
  ],
];

export async function openResponse(
  page: Page,
  mode: { language: string; appearance: string },
  paragraphs = 1,
) {
  const id = 'reading-sheet';
  const sentence =
    'Piranesi is available at the West branch. Your remaining requests need access to other systems.';
  const text = Array.from({ length: paragraphs }, () => sentence).join('\n\n');
  const result = {
    sections: [{ order: 1, content: text, evidences: [] }],
    unresolved: pairs.map(([point, why_it_matters]) => ({
      point,
      why_it_matters,
    })),
  };
  const conversation = {
    id,
    title: 'West branch pickup',
    agent_id: 'bookstore',
    archived: false,
    bookmarks: [],
    metadataRevision: 0,
    last_message_at: 1764162000000,
    queue: [],
    queue_revision: 0,
    cursor: 0,
    messages: [
      {
        id: 'q',
        role: 'user',
        content: 'Check the bookstore and help me coordinate pickup.',
      },
      { id: 'a', role: 'assistant', content: text, result },
    ],
    run: null,
  };
  await page.route(
    (url) => url.pathname === '/v1/threads',
    (route) => route.fulfill({ json: { threads: [conversation] } }),
  );
  await page.route(`**/v1/threads/${id}`, (route) => route.fulfill({ json: conversation }));
  await page.route('**/v1/preferences', (route) =>
    route.fulfill({
      json: {
        language: mode.language,
        appearance: mode.appearance,
        revision: 0,
      },
    }),
  );
  await page.goto(`/#chat/${id}`);
}
