import type { Page } from '@playwright/test';

/** Apply approved terminology to frozen UI labels, preserving authored chat text. */
export async function approvedChatCopy(reference: Page) {
  await reference.evaluate(() => {
    const labels: Record<string, string> = {
      'Rename conversation': 'Rename chat',
      'Share conversation · preview': 'Share chat · preview',
      'Archive conversation': 'Archive chat',
      'Delete conversation': 'Delete chat',
      'Delete conversation?': 'Delete chat?',
      'This permanently removes the conversation and its messages.': 'This permanently removes the chat and its messages.',
    };
    for (const surface of document.querySelectorAll('.actionList, .deleteDialog')) {
      const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.parentElement?.closest('.deleteTarget')) continue;
        const text = node.textContent ?? '';
        const replacement = labels[text.trim()];
        if (replacement) node.textContent = text.replace(text.trim(), replacement);
      }
    }
  });
}
