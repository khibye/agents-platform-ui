import type { Page } from "@playwright/test";

// Match the current Pages rail and the canvas insets in both directions.
export async function alignDesktopShell(reference: Page) {
  await reference.addStyleTag({
    content: `
      @media (min-width: 821px) {
        .shell { margin-inline-start: 66px; padding-inline: 0 8px; padding-block-start: 0; }
      }
    `,
  });
}

// Match the Workspace scrollbar gutter, shortcut removal and dark welcome card paint.
export async function adoptWelcomeUpdates(reference: Page) {
  await reference.addStyleTag({
    content: `
      .work:has(.workspaceOverview) { overflow-y: auto; scrollbar-gutter: stable; scrollbar-width: thin; }
      .workspaceOverview .workspaceShortcuts { display: none; }
      .workspaceOverview .modeChoices { margin-block-end: 32px; }
      html[data-theme="dark"] .workspaceOverview .modeChoices button:first-child {
        background: radial-gradient(ellipse at 3% 0%, #b6879b15, transparent 65%),
          linear-gradient(135deg, #3f343e, #302932);
      }
      html[data-theme="dark"] .workspaceOverview .modeChoices button:nth-child(2) {
        background: radial-gradient(ellipse at 95% 0%, #ae819615, transparent 65%),
          linear-gradient(135deg, #3e333f, #2f2832);
      }
    `,
  });
  await reference
    .locator(".workspaceOverview .modeChoices button:first-child strong")
    .evaluate(title => {
      title.textContent = document.documentElement.lang === "he" ? "פתיחת צ׳אט" : "Start a chat";
    });
}

// Apply the approved New folder action and the relocation of the History toggle.
export async function adoptHistoryControls(reference: Page, candidate: Page) {
  await reference.addStyleTag({
    content: `
      @media (max-width: 820px) {
        .chatShell .work > header { position: relative; padding-inline-start: 47px; }
        .chatShell .work > header > button.ico {
          position: absolute;
          inset-block-start: 9px;
          inset-inline-start: 6px;
          inline-size: 36px;
          block-size: 36px;
          color: #777;
        }
        [dir="rtl"] .chatShell .work > header > button.ico svg { transform: scaleX(-1); }
      }
      html[data-theme="dark"] .dock .writingDesk .writerHint { color: #c5bdc8; }
    `,
  });
  const heading = candidate.locator(".historyHeading");
  if (!(await heading.isVisible())) return;
  // The account action now belongs to Preferences.
  await reference.locator(".sidebar .sidefoot").evaluateAll(rows => rows.forEach(row => row.remove()));
  // Align the reference History heading and its resize boundary to the new toggle slot.
  await reference.addStyleTag({
    content: `
      @media (min-width: 821px) {
        .chatShell .sidebar { width: 261px; margin-inline: 6px 0; padding-block-start: 0; }
        .chatShell .sidebar .historyHeading {
          min-block-size: 54px;
          margin-block-end: 0;
          padding-inline-start: 24px;
        }
      }
    `,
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
      "Single agent": "Single Chaser",
      "שיחות אחרונות": "צ'אטים אחרונים",
      "השיחות שלך יופיעו כאן.": "הצ'אטים שלך יופיעו כאן.",
      "שיחה חדשה": "צ'אט חדש",
      "סוכן יחיד": "צ׳ייסר יחיד",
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
