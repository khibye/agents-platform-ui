# Tact · 25 motion opportunities

**Design review · December 12, 2026**

These are proposals. The examples illustrate individual transitions and need integration and testing before release. The most useful places for motion are moments when the user could lose their place, misread a pending operation or overlook a revision.

## What I checked

I compared the [route map](../../web/src/shell/routing/pages.jsx), components, styles and [browser journeys](../../web/tests/browser/e2e/journeys/) with the [workspace brief](../../WORKSPACE-BRIEF.md), [interaction decisions](interaction-decisions.md), [original reels](references/instagram-motion.md) and [additional examples](references/additional-ux.md). Chats includes saved conversations, drafts and the History view. Preferences and Notifications bookmarks open the same panel. Orchestration contains a static example. MCP registration is a tab-local simulation. Retired destinations and disabled attachment, voice, share and export commands stay inactive.

In fresh Chromium contexts on port 5173, I opened Workspace, Manage workspace, Add MCP, Preferences, Orchestration, Ctrl+K search and a saved chat. I used English light at 1366 × 760 and Hebrew dark with touch emulation at 320 × 760. Preferences were intercepted locally and writes under `/v1/` were blocked. I reviewed editing, mutations, approvals, streaming, pagination, conflicts and failure behavior in code and tests. I did not run those live journeys or change saved data.

The existing page marker, chat entrances, search transitions, title travel, row sorting, drag displacement, counters, message arrivals, editor resizing, activity disclosures, running indicators, menu and dialog exits, switch thumb and deployment status fade are already covered. The proposals below address other transitions. I searched Google for `site:developer.chrome.com animate details content interpolate-size`, checked the Chrome example directly and used web searches and primary references for the other techniques. Timings here are design estimates.

## Reading the examples

- **Small** means local styling or one event. **Medium** adds state or measurement within a feature. **Large** coordinates multiple states, views or asynchronous updates.
- The examples use proposed variables, selectors and event callbacks alongside existing component names. `cue(node, frames, ms)` represents a small wrapper around `node.animate(frames, { duration: ms, easing: 'ease-out' })`. It returns the animation, skips missing or detached nodes, hidden tabs, forced colors and reduced motion, and cancels only the previous cue on that decoration. Cancel on unmount, route change and motion preference changes. [Web Animations](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate) and [cancellation](https://developer.mozilla.org/en-US/docs/Web/API/Animation/cancel).
- **Reduced motion applies to every item.** Set the actual state, focus, content and scroll position immediately. Skip the animation and keep the stated text, control or static mark. Place all CSS enhancements inside `@media (prefers-reduced-motion: no-preference) and (forced-colors: none)`. Use existing semantic tokens, localize new text in English and Hebrew and hide decorative layers from assistive technology. [W3C on interaction motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) and [status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- Use logical start/end for the interface, preserve the direction of individual messages and keep the physical positions of toolbar controls and user messages. All decorative layers ignore pointer events. Keep one cue per event and leave urgent actions available throughout. Prefer a small transform or opacity change and measure any layout exception. [Logical positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/inset-inline-start) and [animation performance](https://web.dev/articles/animations-guide).

## Selected priorities

These seven proposals earn their place by explaining a state change, preserving the reader’s place, or preventing a wrong action. The rest remain research ideas.

| Priority | Proposal | Why it earns motion | Acceptance check |
| --- | --- | --- | --- |
| First | 8. Reveal the changed folder-path suffix | Helps people confirm the destination before moving a chat or folder. | Keep the shared ancestor path still and show only the new suffix. |
| First | 10. Restore the composer draft after a queued edit | Shows that the original draft was kept and makes focus return predictable. | Preserve the exact draft and cursor without moving the composer. |
| First | 12. Show the Stop request awaiting acknowledgement | Separates requesting a stop from the server confirming it. | Leave the target in place and keep its label meaningful during slow or failed stops. |
| First | 19. Point out changed approval values | Helps reviewers find what changed before accepting an action. | Highlight only changed values and preserve their plain-text state in reduced motion. |
| First | 24. Locate an existing MCP registration | Takes the user to the connection they were trying to add. | Keep the form draft intact and point out the matching record once. |
| Prototype | 15. Mark the boundary when older messages arrive | Gives readers a landmark after a large pagination step. | Keep the currently visible text anchored and avoid triggering the cue during ordinary scrolling. |
| Prototype | 17. Connect a source link to its answer paragraph | Clarifies which claim the source supports before the user follows the link. | Show one quiet cue for the linked paragraph on pointer hover or keyboard focus. Leave the citation link’s navigation intact. |

Apply these in their local interaction paths. Prefer brief, interruptible opacity or transform changes. Preserve focus, browser history, scroll position, and the user’s motion preference before adding any movement. [Google web.dev performance guidance](https://web.dev/articles/animations-guide), [W3C motion accessibility guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).

## Workspace and navigation

### 01. Open the contents of Manage workspace · Small

In [WorkspaceManagement](../../web/src/workspace/home/tools/WorkspaceManagement.jsx), Chromium showed only the chevron rotating. Let the Connected systems row unfold directly below the summary, then close along the same path. Native disclosure and keyboard behavior remain available. Skip interpolation if the browser lacks support or focus enters the link during expansion. [Chrome’s disclosure example](https://developer.chrome.com/blog/styling-details).

```css
@supports selector(details::details-content) and (interpolate-size: allow-keywords) {
  .resourceMenu::details-content {
    interpolate-size: allow-keywords;
    block-size: 0;
    overflow: clip;
    transition: block-size var(--motion-fast) ease-out,
                content-visibility var(--motion-fast) allow-discrete;
  }
  .resourceMenu[open]::details-content { block-size: auto; }
  .resourceMenu:has(button:focus-visible)::details-content { transition: none; }
}
```

### 02. Find the same Recent row on Back · Medium

[Page restoration](../../web/src/shell/routing/scroll/use-page-scroll.js) restores scroll coordinates. A chat can change rank while it is open. On return, fade a small underline beneath the originating title if the same ID is still visible. Store the ID against the originating history entry in memory. Skip a missing or offscreen row and leave the restored scroll position alone. [Browser history traversal](https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event).

```js
const origin = recentOrigins.get(location.key);
if (navigationType === 'POP' && origin === chat.id && visible) {
  cue(titleUnderline, { opacity: [0.7, 0.7, 0] }, 520);
}
```

### 03. Explain a search match on focus · Large

In [Workspace results](../../web/src/workspace/home/recent/search/WorkspaceSearchResults.jsx) and filtered History, keep the matched substring underlined. Strengthen that underline once when the user tabs into a result. This helps distinguish a matching ancestor in a slash query from the leaf name. Extend [TitleSearch](../../web/src/ui/titles/search/title-search.ts) to map normalized offsets back to original graphemes. Skip ambiguous mappings. Preserve `dir="auto"` and never inject HTML. [Grapheme segmentation](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter).

```css
.match { text-decoration: underline 1px; text-underline-offset: .18em; }
button:focus-visible .match {
  text-decoration-thickness: 2px;
  transition: text-decoration-thickness var(--motion-fast);
}
```

### 04. Reveal hidden destinations on short screens · Small

The [compact Pages menu](../../web/src/shell/layout/navigation/rail/disclosure/focus-selected.js) can open already scrolled to its selection. Fade a small line into the top or bottom padding when more destinations exist on that side. Never obscure a label or move keyboard focus. Both directions use vertical scroll measurements. [Element geometry](https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect).

```js
const remaining = panel.scrollHeight - panel.clientHeight - panel.scrollTop;
setEdges({ above: panel.scrollTop > 1, below: remaining > 1 });
// On a false → true edge change, after rendering the static line
if (newlyVisible) cue(edgeLine, { opacity: [0, 1] }, 120);
```

### 05. Show how the sample briefing fits together · Medium

On the [Orchestration preview](../../web/src/workspace/screens/details/ScreenSurface.jsx), add an optional “Show how this plan fits together” disclosure. Fade in a single bracket joining the analytics and correspondence rows to the briefing, with a short written explanation. Reverse on close. Mirror the bracket at inline start. Keep “Design preview” visible. All three numbers stay static, so the example implies no execution. [Disclosure semantics](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

```css
.planBracket { inset-inline-start: 0; opacity: 0; transition: opacity var(--motion-fast); }
.planBracket:dir(rtl) { scale: -1 1; }
.planExplanation[aria-expanded="true"] ~ .planBracket { opacity: 1; }
```

## History, folders and dialogs

### 06. Make the touch hold discoverable · Medium

A [240 ms hold](../../web/src/conversation/history/folders/drag/input/touch-hold.js) starts dragging a chat or folder. During the last 150 ms draw a small vertical stroke beside the stationary source title. Quick taps and normal scrolling should never show a completed stroke. Clear it on activation, cancellation or release. Keep Move available from More. [Pointer cancellation](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html) and [drag alternatives](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

```js
const timer = setTimeout(() => {
  if (stillHolding()) hold.current = cue(stroke, { transform: ['scaleY(0)', 'scaleY(1)'] }, 150);
}, 90);
return () => { clearTimeout(timer); hold.current?.cancel(); };
```

### 07. Indicate a real resize limit · Small

When [History width](../../web/src/shell/layout/content/history/WidthDivider.jsx) or a section height reaches its computed limit, briefly thicken a short section of the divider. It explains why further input has no effect. Keep direct pointer tracking, keyboard values and the separator’s hit area stable. Re-arm only after moving away from the limit. [Window splitter guidance](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/).

```js
const edge = wanted < min ? 'min' : wanted > max ? 'max' : null;
if (edge && edge !== previousEdge) {
  cue(limitMark, { transform: ['scale(1)', vertical ? 'scaleX(2)' : 'scaleY(2)', 'scale(1)'] }, 180);
}
```

### 08. Uncover only the changed destination path · Medium

[Move chat and Move folder](../../web/src/conversation/folders/picker/tree/DestinationBrowser.jsx) already keep the selected full path visible through filtering. When selection changes from Finance / Q1 to Finance / Q2, leave Finance fixed and reveal an underline under Q2 from logical start. Compare folder IDs, preserve the full isolated path and use the parent’s last segment when moving up. Browsing, filtering and opening a branch must never imply confirmation. [WAI on selection versus focus](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).

```js
const firstChange = nextPath.findIndex((part, i) => part.id !== oldPath[i]?.id);
const suffix = firstChange < 0 ? nextPath.slice(-1) : nextPath.slice(firstChange);
if (selectedId !== previousId && suffix.length) {
  const origin = rtl ? 'right' : 'left';
  cue(suffixLine, { transformOrigin: [origin, origin], transform: ['scaleX(0)', 'scaleX(1)'] }, 160);
}
```

### 09. Flag a changed deletion scope · Medium

[Delete folder](../../web/src/conversation/history/folders/forms/management/FolderOperation.jsx) already animates counts and button copy. If another tab changes the scope after review, replace the normal count entrance with a stationary “Contents changed. Review again” notice and a short expanding rule. Compare the server’s scope token even if counts match. Show exact fresh counts immediately and keep explicit confirmation. [W3C on reviewing deletion](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html).

```js
const changed = previousPreview && preview && previousPreview.scope !== preview.scope;
if (recursive && changed && refreshedAfterConflict) {
  cue(reviewRule, { transform: ['scaleX(.25)', 'scaleX(1)'] }, 170);
}
```

## Composer and queue

### 10. Show the original draft returning · Medium

[useDraft](../../web/src/conversation/compose/input/use-draft.js) temporarily replaces an unsent draft with a queued item. After Save or Cancel actually restores nonempty text, reveal “Draft restored” once in the existing hint area, then return to the normal hint. Reserve the hint width, keep the textarea mounted and leave the caret and input method alone. A conflict message takes priority. [Status feedback without focus changes](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

```js
const restored = sameChat && restoredPreviousDraft && !conflict && restoredText.trim();
const hint = restored ? t('chat:queue.draftRestored') : normalHint;
useLayoutEffect(() => {
  if (restored) cue(hintRule.current, { transform: ['scaleX(0)', 'scaleX(1)'] }, 160);
}, [restored]);
```

### 11. Separate held messages from the running answer · Small

The [queue heading](../../web/src/chat/composer/overflow/queue/heading.tsx) already swaps Pause and Resume and animates the count. When the server confirms a pause, extend a small horizontal rule between the queue label and its rows. Retract it on resume. The rule belongs to the queue alone, so an ongoing reply still looks active. Leave the paused label readable and avoid replay on reload. [Visual state beyond color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

```css
.queueHoldRule { transform: scaleX(0); transform-origin: left; transition: transform var(--motion-fast); }
.queueHoldRule:dir(rtl) { transform-origin: right; }
[data-paused="true"] .queueHoldRule { transform: scaleX(1); }
```

### 12. Distinguish Stop requested from Stopped · Medium

[RunControl](../../web/src/conversation/compose/controls/delivery.jsx) changes its accessible label and hint while the same square stays visible. On touch the user may miss that distinction. Show the localized “Stopping…” text beside the current run status and fade in a short stationary dash once. Hold until the server reports the actual outcome. A disconnect or timeout cannot confirm cancellation. Keep Send, Stop and the draft hint in place. [Status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

```js
const stopping = chat.state === 'running' && chat.stopRequested;
const caption = stopping ? t('chat:run.stopping') : normalCaption;
if (sameRun && stopping && !wasStopping) {
  cue(pendingDash, { opacity: [0, 1] }, 120);
}
```

### 13. Explain an interrupted reorder · Large

[QueuePreview](../../web/src/conversation/compose/queue/reorder/motion/preview.js) already settles displaced rows. If another tab changes the queue while a move is active, fade in a bracket beside the surviving source in its authoritative location. Pair it with “Queue changed. Move cancelled.” Use a separate mark in the heading if the source disappeared. Require a confirmed conflict, excluding normal local acknowledgements and Escape. [Alternatives to dragging](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

```js
if (moveConflict && gesture.chatId === chat.id) {
  const mark = marksById.get(gesture.sourceId);
  cue(mark?.isConnected && isVisible(mark) ? mark : headingMark, { opacity: [1, 1, 0] }, 640);
}
```

## Reading, navigation and evidence

### 14. Identify the exact prompt after a rail jump · Medium

The [rail](../../web/src/chat/navigation/rail/markers/position/track.ts) already selects the destination immediately. Several prompts near the bottom can share the same final scroll offset. Once a requested jump arrives, briefly outline the chosen prompt’s text edge. Do this once per jump, including zero-distance jumps. Skip hover, normal reading, interrupted travel and stale page loads. Keep focus on the transcript and the index stationary. [Scroll completion and its no-movement exception](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event).

```js
if (target.current === jump && jump.arrived && lastMarked.current !== jump) {
  lastMarked.current = jump;
  cue(promptEdges.get(requestedKey), { opacity: [1, 1, 0] }, 540);
}
```

### 15. Mark the join after loading earlier messages · Large

[HistoryBoundary](../../web/src/chat/navigation/paging/presentation/HistoryBoundary.jsx) shows loading and retry, and [restoreAnchor](../../web/src/chat/navigation/paging/anchors.ts) puts the same visible message back in place. Once the button moves or disappears, there is no visual boundary between fetched history and the material already on screen.

Before an older-page or gap request, identify the first **previously loaded** message immediately after that boundary in [TranscriptBody](../../web/src/conversation/transcript/body.jsx). After an accepted merge and anchor restoration, let a thin broken rule in the existing space above that message contract toward the center and dissolve. A partial gap still has its button. Show the rule only where a join is visible. Do not animate the messages, adjust scroll again or run on a rail jump. Under reduced motion, the rule can stay static until the next deliberate scroll. [Scroll geometry](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollTop) and [existing one-pixel anchor test](../../web/tests/browser/e2e/journeys/reader-follow/pagination/history.spec.ts).

```js
const seam = seamsByMessageKey.get(boundary.nextLoadedKey);
if (accepted && sameThread && kind !== 'target' && joined && seam && isVisible(seam)) {
  cue(seam, [
    { transform: 'scaleX(1)', opacity: .8, offset: 0 },
    { transform: 'scaleX(1)', opacity: .8, offset: .55 },
    { transform: 'scaleX(.4)', opacity: 0 }
  ], 700);
}
```

### 16. Signal a new answer while reading above it · Large

[Jump to latest](../../web/src/chat/navigation/latest/JumpToLatest.tsx) currently identifies distance from the bottom. Give its edge a small filled dot when a new final answer arrives in this thread while the reader is detached. Reveal it once, keep it until the reader reaches the live edge and extend the accessible label to say “New answer below”. Keep the arrow still. Ignore replay, progress, approvals and historical pages. [Observation of visible content](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API).

```js
const fresh = acceptedLiveFinal && sameThread && detached;
const unreadBelow = atLiveEdge || threadChanged ? false : wasUnread || fresh;
if (unreadBelow && !wasUnread) cue(dot, { transform: ['scale(.5)', 'scale(1)'] }, 140);
```

### 17. Connect a citation to the paragraph it supports · Small

[SectionsAnswer](../../web/src/conversation/transcript/messages/formats/sections.jsx) already groups each paragraph with its evidence. Today [citation hover](../../web/src/ui/theme/messages/transcript/content.css) changes the link color, leaving the paragraph unchanged. While a valid evidence link has keyboard focus or a fine pointer rests over it, extend a slim line beside **only its own paragraph**. Keep it visible when moving between sources in that section. Retract it on exit. Preserve the link underline, confidence, focus ring and direct navigation. Pure touch still opens the source on the first tap. The line follows the section’s interface direction, independent of the citation’s LTR wrapper. [Relational selectors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has).

```css
.answerSection { position: relative; }
.answerSection > .answer { position: relative; }
.answerSection > .answer::before {
  content: ""; position: absolute; inset-block: 0; left: -7px; width: 2px;
  pointer-events: none; background: var(--text-accent); transform-origin: bottom;
  transform: scaleY(0); transition: transform var(--motion-fast) ease-out;
}
.answerSection:dir(rtl) > .answer::before { left: auto; right: -7px; }
.answerSection:has(.citation a:focus-visible) > .answer::before { transform: scaleY(1); }
@media (hover: hover) and (pointer: fine) {
  .answerSection:has(.citation a:hover) > .answer::before { transform: scaleY(1); }
}
```

### 18. Follow a keyboard move of Unresolved · Medium

Enter or Space on the [inspector header](../../web/src/conversation/transcript/response/unresolved/movement/use-movement.js) switches sides instantly. After the existing position calculation, let the header’s decorative edge settle from the old side by at most 8 px. This gives a directional cue without sweeping a panel over the answer. Calculate from physical rectangles, including vertical swaps on phones. Pointer drag and arrow steps remain direct. [Keyboard access](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html).

```js
const before = panel.getBoundingClientRect();
switchSide(panel);
const after = panel.getBoundingClientRect();
const step = d => Math.sign(d) * Math.min(8, Math.abs(d));
const start = [step(before.x - after.x), step(before.y - after.y)];
if (start.some(Boolean)) cue(headerLine, { translate: [start.join('px ') + 'px', '0px 0px'] }, 140);
```

## Approval and structured editing

### 19. Show exactly which reviewed values changed · Large

[ApprovalFacts](../../web/src/conversation/transcript/approval/fields/display/facts.jsx) displays the latest proposal after editing. On a confirmed revision, reveal a small “Changed” label beside each affected field. Show a localized summary for additions, removals and changes below the six visible facts. Keep all values and the consequence immediately readable. Compare validated values by key within the same interrupt and action, including nested data. If that identity is uncertain, show the full proposal without a comparison. Saving still requires a separate decision. [Review before submission](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html).

```js
if (sameAction && next.revision > prior.revision && acknowledgedEdit) {
  const keys = new Set([...Object.keys(beforeArgs), ...Object.keys(afterArgs)]);
  const changed = [...keys].filter(key => !equalJson(beforeArgs[key], afterArgs[key]));
  for (const key of changed) cue(visibleLabels.get(key), { opacity: [.5, 1] }, 140);
}
```

### 20. Show which decisions remain in a batch · Medium

[BatchReview](../../web/src/conversation/transcript/approval/batch/review.jsx) already checks whether the full form can submit. Add a compact row of segments above the choices, one per action in document order. Fill the corresponding segment when that action has a valid choice, empty it on invalid edits and show a localized “2 of 3 reviewed”. Approve and Reject have equal weight. Reset on revision change. A full row means ready for explicit confirmation. [Status announcements](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

```js
const covered = entries.map(entry => Boolean(reviewReady([entry])));
const reviewed = covered.filter(Boolean).length;
if (sameRevision && covered[i] !== previous[i]) {
  cue(segment[i], { transform: covered[i] ? ['scaleY(0)', 'scaleY(1)'] : ['scaleY(1)', 'scaleY(0)'] }, 130);
}
```

### 21. Keep the same JSON field in view after Format · Large

The [JSON editor](../../web/src/conversation/transcript/approval/fields/code/editor.jsx) currently resets selection and scroll to the beginning. Map the selected token’s structural path into the new JSON, restore its position and briefly fade a mark beside its line number. Preserve the editor’s own direction and the surrounding approval scroll. Skip the cue if the mapping is ambiguous, invalid or read-only. [CodeMirror’s editor view API](https://codemirror.net/docs/ref/#view.EditorView.scrollIntoView).

```js
view.dispatch({
  changes: { from: 0, to: view.state.doc.length, insert: formatted },
  selection: { anchor: mappedOffset },
  effects: EditorView.scrollIntoView(mappedOffset, { y: 'nearest' })
});
view.requestMeasure({ read: () => findGutterMark(view, mappedOffset),
  write: mark => cue(mark, { opacity: [1, 1, 0] }, 600) });
```

## Preferences and Connected systems

### 22. Explain a blocked notification permission · Medium

If permission is denied, [DesktopNotificationSetting](../../web/src/workspace/screens/notifications/DesktopNotificationSetting.jsx) replaces the switch with a recheck action. Introduce the recheck action with a brief reveal of its underline, keeping the blocked explanation visible immediately. If the removed control owned focus, transfer it to the replacement while the panel remains open. Skip initial load and preserve the current switch animation. [Notification permission states](https://developer.mozilla.org/en-US/docs/Web/API/Notification/permission_static).

```js
if (panelOpen && becameBlocked) {
  if (oldControlHadFocus) recheck.focus({ preventScroll: true });
  cue(recheckLine, { transform: ['scaleX(0)', 'scaleX(1)'] }, 150);
}
```

### 23. Acknowledge a slow appearance or language request · Medium

[useAppearance](../../web/src/shell/state/appearance.js) applies saved preferences. If a user-initiated request outlasts 180 ms, fade in a short pending line below that fixed toolbar slot. Keep it steady until the request resolves. Cancel on a newer revision, failure or navigation and retain the normal error message. Apply the new palette or direction atomically. Keep the icon, layout and focus ring independent of the line. [Visible keyboard focus](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html).

```css
.preferencePending { opacity: 0; transition: opacity 90ms ease-out; }
.preferenceSlot[aria-busy="true"] .preferencePending {
  opacity: 1;
  transition-delay: 180ms;
}
```

### 24. Locate an already registered MCP endpoint · Medium

When [ConnectionForm](../../web/src/workspace/screens/collections/registration/ConnectionForm.jsx) rejects a duplicate, include the existing registration’s display name in the error. Offer “Show existing” to reveal the matching preview row with a temporary bracket. Keep the original input and its error, and leave focus in the form until that action is chosen. Match only normalized endpoints from the current account’s preview entries. Keep URLs LTR and never contact the endpoint. [Error identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html) and [nearest scroll alignment](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollIntoView).

```js
const match = rows.find(row => row.endpoint === normalizedEndpoint);
const row = match && rowRefs.get(match.id);
if (showExistingRequested && row) {
  row.focus({ preventScroll: true }); // Give this row tabIndex={-1}
  row.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  cue(row.querySelector('.duplicateMark'), { opacity: [1, 1, 0] }, 680);
}
```

### 25. Carry the new system name into the list · Large

[Connections](../../web/src/workspace/screens/collections/Connections.jsx) already collapses the form and fades the simulated deployment status. On successful local registration, let a thin line beneath the new name shrink from the measured width of the entered name to the width of the list label. Keep name and URL readable throughout. Run once for the new preview ID, skip clipped names, hydration and duplicate errors, and leave the simulated status timing untouched. [Measuring a rendered element](https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect).

```js
const width = rowName.getBoundingClientRect().width;
if (newPreviewId === row.id && width > 0 && typedWidth > 0 && !clipped) {
  const ratio = Math.min(1.25, Math.max(.75, typedWidth / width));
  cue(nameLine, { transform: ['scaleX(' + ratio + ')', 'scaleX(1)'], opacity: [.8, 0] }, 220);
}
```

## Acceptance checks for any selected proposal

- **01–05** · Open and reverse with keyboard and touch. Check Back after a reorder, mixed-script matches, short landscape Pages and the preview label. Confirm no action starts from the example.
- **06–09** · Try a short tap, pan, hold, cancellation, keyboard resize at each boundary, nested destinations with duplicate names and stale deletion scopes with identical counts.
- **10–13** · Keep an unsent draft while editing a queued item. Introduce a rejected save, slow Stop, reconnection and a second tab reordering while the first is dragging. Verify text, focus and authoritative order.
- **14–18** · Exercise a loaded and unloaded jump, two bottom targets, a failed fetch, a partial gap and a new answer while detached. Preserve the existing one-pixel anchor tolerance. Check adjacent citations, unsafe plain-text sources and both axes of the Unresolved panel.
- **19–25** · Try nested and hidden edits, reordered keys, invalid batch entries, a long formatted document, denied permission, slow settings saves, duplicate normalized URLs and reload. Verify no proposal executes on edit and no registration reaches a real service.
- Repeat in English and Hebrew, both themes, desktop and 320 px touch, keyboard-only, reduced motion and forced colors. Check rapid reversal, route changes and unmount. A cue that alters focus, message order, the reading anchor or the moment a command becomes available fails the review.
