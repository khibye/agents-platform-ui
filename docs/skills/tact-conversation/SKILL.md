---
name: tact-conversation
description: Preserve Ace History, search, transcript anchoring, editing, queued delivery, tool review and recovery when changing chat behavior.
---

# Conversation continuity

Keep account, destination, thread, run, request and approval identities distinct. Changing destination changes conversation context. Abandoning an empty draft leaves no saved chat.

## Find and return

- Sort History and Recent by message activity, including replies. Opening a chat leaves its order unchanged. Show the age of the last sent client message separately. On desktop swap age and More in one slot on hover or focus. Hold the dots through menu dismissal. Keep both accessible on touch.
- Search in the same heading row. Preserve folder expansion on clear. Opening More and cancelling its dialog retains the query, result scroll and active chat. Return focus to that row. Selecting a result clears search, expands its ancestor path and scrolls only the relevant History section.
- A folder search result opens the newest direct unarchived chat, then the first eligible nested branch in display order, otherwise the folder in History. Regular folder rows toggle expansion. Keep the leading chevron and align guides beneath the folder icon.
- Rename the exact title in place, caret at the end. Enter or blur saves and Escape cancels. Unfiling keeps the chat. Dissolving a folder reparents its contents. Keep chat deletion a distinct confirmed action.

## Keep the reader oriented

Pin the title and composer. Follow live replies at the bottom, preserve position when reading older turns and return to the bottom on explicit send. Prepending older pages preserves the visible turn. Selecting a marker moves the transcript and keeps the turn rail steady.

Focus a writable composer on entry. Enter sends outside IME composition. Shift+Enter and Ctrl+Enter insert a newline. During past-message editing, keep the disabled composer draft and index in place. Change Edit to Cancel in the same slot and place Save and regenerate beside it. Fit the caret and current line immediately, grow upward first and cap at 12 lines. Escape restores size and focus. Explain that saving replaces the original message and later replies.

## Follow the acknowledged run state

| State | Available behavior |
| --- | --- |
| Running | One active run. Show Stop in the send position. Queue follow-ups in order or steer a selected item when allowed. |
| Approval pending | Preserve the draft, pause dispatch and show the target, arguments, identity and consequence. Allow approve, edit or reject. Editing alone never executes. |
| Stopped or failed | Hold queued work. Offer Continue when stopped. Preserve completed effects and prior turns. |
| Completed | Dispatch the next item only when unpaused. Keep receipts in Run activity. Render ordered sections with their own verified evidence and unresolved points separately. |
| Disconnected | Rejoin the same run. Reconcile uncertain effects on the server before continuing. Never replay the original prompt automatically. |

Use disposable conversations for regression tests. Check visible delivery and server state together.

```text
Send A → queue B → approval interrupts A → reload a second tab
Edit proposal → verify no execution → reject → inspect receipt
Verify queue state in both tabs → resume if held → B appears once
```

## Resolve destinations and conversation changes centrally

| Layer | Responsibility |
| --- | --- |
| `web/src/shell/routing` | Decode workspace and chat routes, commit navigation and supply selected conversation state. A saved chat is addressed by `/chat/:id` inside the hash router. The open Chats fallback uses `/workspace?history=1`. |
| `web/src/conversation/history` | Display the selected, expanded, filtered and archived rows. Derive eligible fallback targets from the current saved list. |
| `web/src/conversation/transcript` | Present the reader, arrival, activity, times and approval surfaces. Preserve conversation identity while a replacement view loads. |
| `web/src/services/chat` | Decode, normalize and merge approved server state. Keep recoverable thread, stream and pagination boundaries. |
| `services/core` | Own committed turns, command acceptance, queue state, authoritative timestamps and run lifecycle. |

Use the central route and action handlers for row picks, search results, archive, restore, recursive deletion and history traversal. A component should describe which thread to open. Presentation should handle pending, outgoing, incoming and reduced-motion states once for the affected transcript. Keep unchanged chrome stationary and keep outgoing surfaces out of keyboard and assistive navigation. Rapid selections must settle on the last eligible target.

If a recursive deletion removes the open chat, move to the latest surviving active chat. If none survives, leave Chats open with its empty state. If the current chat survives, preserve it. Resolve this after the server confirms which chats were removed. Opening another chat does not change the recency ordering. Replacing a route that has just lost its thread avoids leaving a dead route in the immediate Back path.

```text
Successful recursive deletion
→ Match returned removed IDs against selected thread
→ Selected survives: preserve the reader
→ Selected removed and a thread survives: open latest eligible active thread
→ Selected removed and none survives: show the Chats empty state
```

## Draw a line between expressions of intent and committed messages

| Event | What the reader can rely on |
| --- | --- |
| Typing or queueing | A draft or queue entry is local or pending work. No committed message time appears. |
| Request pending | Keep a distinct in-flight state. Return to the live edge after explicit send, with the existing messages moving coherently when motion is enabled. |
| Server acknowledges the send | The message becomes a saved turn with its authoritative send time. Its time can appear before an agent reply. |
| Chaser result is persisted | The reply can receive its saved time. Unavailable times from legacy history stay blank. |
| Reconnect or history page | Merge by stable identities and cursor, preserve already visible results and keep the reader anchored if they are reviewing older turns. |
| Replace and regenerate | Replace the displayed suffix when the server accepts the edit. Use the same transition policy as other content replacements while preserving the draft and chosen reader position on failure. |

Format timestamps with the browser local calendar. Show Today and Yesterday with their exact date. Show the exact date alone for older days. Use the same previous-row check across page boundaries so adjacent pages from one date do not create duplicate dividers. Unknown time never inherits the current time or a neighboring message's time.

Do not persist speculative state from an animation callback. An arrival is presentation of a state change with stable message identity. It should neither discard a pending command nor trigger a duplicate command if a transition is interrupted. Initial hydration and reading-position restoration should use their own position contract. They are distinct from explicit send.

```text
Record visible thread, row ID and top offset
→ Prepend server page and merge duplicate IDs
→ Find the same visible row
→ Correct only the reader scroller by the remaining offset delta
→ Maintain the same behavior on reduced motion
```

## Test path equivalence and authority

- Open a saved chat by History, Workspace Recent, an agent-filter result, a folder result, Back or Forward, and a direct cold load. Include a delayed response and two selections in quick succession.
- Archive and undo, delete the active chat with a surviving fallback, and recursively delete the last chat. Verify selection, focus, new route and History state after the change.
- Send in a short and a long conversation, while at the bottom and while reading above it. Test first-send handoff, rejection and retry, queued follow-up, live streaming, and final result. Use intermediate frames to detect an immediate snap even when the final pixel position is correct.
- Save a past edit that regenerates a response, cancel an edit, and force a revision conflict. Compare the outgoing and incoming content with the authoritative state. Keep controls away from the warning line and preserve the draft when the command fails.
- Reload a saved conversation after acceptance. Verify timestamps, approval state, cursor order, dates across history pages, and absence of fabricated times for older records. Use localized Playwright cases including Hebrew RTL, reduced motion and narrow viewports, as well as a real disposable service fixture.
