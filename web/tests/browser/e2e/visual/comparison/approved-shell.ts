import type { Page } from "@playwright/test";

// The approved content now shares the desktop viewport with the Pages rail.
// Keep the prototype frozen and render its content at the same available width.
export async function reservePagesRail(reference: Page) {
  await reference.addStyleTag({
    content: "@media (min-width: 821px) { .shell { margin-inline-start: 66px; } }",
  });
}

// Apply the approved New folder action and the relocation of the History toggle.
export async function adoptHistoryControls(reference: Page, candidate: Page) {
  const heading = candidate.locator(".historyHeading");
  if (!(await heading.isVisible())) return;
  // The account action now belongs to Preferences.
  await reference.locator(".sidebar .sidefoot").evaluateAll(rows => rows.forEach(row => row.remove()));
  // Attach the resize boundary to History's edge without an extra end margin.
  await reference.addStyleTag({
    content:
      "@media(min-width:821px){.chatShell .sidebar{width:261px;margin-inline:6px 0}}",
  });
  const control = await heading
    .locator(".newFolderTrigger")
    .evaluate((el) => el.outerHTML);
  await reference.locator(".historyHeading button").first()
    .evaluate((first, html) => {
      first.nextElementSibling?.remove();
      first.insertAdjacentHTML("afterend", html);
    }, control);
}

// Apply only the user's approved vocabulary changes to the frozen reference.
export async function adoptChatWording(reference: Page) {
  await reference.evaluate(() => {
    const replacements: Record<string, string> = {
      "Recent conversations": "Recent chats",
      "Your conversations will appear here.": "Your chats will appear here.",
      "New conversation": "New chat",
      "שיחות אחרונות": "צ'אטים אחרונים",
      "השיחות שלך יופיעו כאן.": "הצ'אטים שלך יופיעו כאן.",
      "שיחה חדשה": "צ'אט חדש",
    };
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeValue && replacements[node.nodeValue])
        node.nodeValue = replacements[node.nodeValue];
    }
  });
}
