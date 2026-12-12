# Motion recipes 14–25

Use the [main playbook](SKILL.md) for the shared motion scope, anchors, interruption and input conventions. Apply each enhancement after its real state is committed. Render decorations independently of interactive controls. Existing localized labels, stable IDs and service acknowledgements are authoritative.

## 14 · Identify the exact prompt after a rail jump

**Trigger:** A requested, un-aborted rail jump arrives. Several messages near the end can share the same final scroll offset. Outline only the selected prompt's text edge once. A zero-distance jump can settle immediately. Ordinary scrolling and fetching a page from another thread trigger no cue.

```js
function markJumpArrival({ jump, currentJump, marked, marks, motion }) {
  if (jump !== currentJump || !jump?.arrived || marked.has(jump)) return;
  marked.add(jump);
  motion.cue(marks.get(jump.requestedKey), { opacity: [1, 1, 0] }, 540);
}
```

Use an in-memory WeakSet for object identities. **Check:** Two bottom targets, a delayed unloaded target, user interruption, same target twice with different jump requests, and a zero-distance jump.

## 15 · Mark the join after loading earlier messages

**Prototype. Trigger:** An accepted older-page or gap response joins threads of already loaded reading content. Before requesting, identify the first previously loaded message after the boundary. Mark its seam only after restoring the visible scroll anchor. A partial gap retains its original loading control.

```js
function markPageJoin({ accepted, sameThread, targetJump, joined, seam, isVisible, motion }) {
  if (!accepted || !sameThread || targetJump || !joined || !seam || !isVisible(seam)) return;
  motion.cue(seam, [
    { scale: "1 1", opacity: 0.8, offset: 0 },
    { scale: "1 1", opacity: 0.8, offset: 0.55 },
    { scale: "0.4 1", opacity: 0 },
  ], 700);
}
```

Render a thin dashed mark in reserved space. With reduced motion a static seam can persist until the first deliberate scroll. **Check:** Prepended, merged, failed and partial pages. Visible message ID and its top stay anchored. The cue cannot cause a second scroll adjustment.

## 16 · Signal a new answer while reading above it

**Trigger:** A new final answer is acknowledged while the reader is detached. Add a stationary dot on Jump to latest and provide a localized accessible label such as “New answer below”. Persist the dot until reaching the live edge or switching threads. Ignore replay, queued states, approvals, deltas and historical pages.

```js
function nextUnreadBelow({ wasUnread, acceptedLiveFinal, detached, atLiveEdge, threadChanged }) {
  if (atLiveEdge || threadChanged) return false;
  return wasUnread || (acceptedLiveFinal && detached);
}
function markUnreadTransition(previous, current, dot, motion) {
  if (!previous && current) motion.cue(dot, { scale: [0.7, 1] }, 140);
}
```

**Check:** Multiple finals, duplicate final event, jump to latest and switch thread. The control and reader's current position do not move.

## 17 · Connect a citation to the paragraph it supports

**Prototype. Trigger:** A valid evidence link receives keyboard focus or fine-pointer hover. Extend a line beside only its own answer paragraph. Grouping prevents the line disappearing while moving between citations for that paragraph. Direct navigation and the citation's own focus styling remain intact.

```css
.answerSection > .answer { position: relative; }
.answerSection > .answer::before {
  content: "";
  position: absolute;
  inset-block: 0;
  inset-inline-start: -7px;
  inline-size: 2px;
  background: var(--text-accent);
  scale: 1 0;
  transform-origin: center bottom;
  pointer-events: none;
}
.answerSection:has(.citation a:focus-visible) > .answer::before { scale: 1 1; }
@media (hover: hover) and (pointer: fine) {
  .answerSection:has(.citation a:hover) > .answer::before { scale: 1 1; }
}
@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  .answerSection > .answer::before { transition: scale 160ms ease-out; }
}
```

Place the decoration relative to a wrapper using the interface direction if answer text independently uses `dir="auto"`. **Check:** Adjacent paragraphs, unsafe/non-link source text, multiple sources and touch. First tap still opens the source.

## 18 · Follow a keyboard move of Unresolved

**Trigger:** Keyboard activation switches the inspector side. Measure before and after actual placement, then offset only the header's decoration by at most 8 px along the observed axes. Pointer drag and incremental arrow movements remain direct.

```js
function markInspectorMove(before, after, headerLine, motion) {
  const clamp = (value) => Math.max(-8, Math.min(8, value));
  const x = clamp(before.x - after.x);
  const y = clamp(before.y - after.y);
  if (!x && !y) return;
  motion.cue(headerLine, { translate: [`${x}px ${y}px`, "0px 0px"] }, 140);
}
```

**Check:** Keyboard moves in Hebrew and English, horizontal on desktop and vertical when stacked. The answer and accessible dock labels stay available.

## 19 · Show exactly which reviewed values changed

**Selected proposal. Trigger:** A confirmed edit returns a newer revision of the same interrupt and action. Diff validated values by key, using stable comparison for nested objects. Show changed, removed and added fields in readable text, including fields hidden by the summary. Keep full values visible. Editing never implies execution or approval.

```js
function changedFields(prior, next, equalJson) {
  const keys = new Set([...Object.keys(prior), ...Object.keys(next)]);
  return [...keys].flatMap((key) => {
    if (!Object.hasOwn(prior, key)) return [{ key, kind: "added" }];
    if (!Object.hasOwn(next, key)) return [{ key, kind: "removed" }];
    return equalJson(prior[key], next[key]) ? [] : [{ key, kind: "changed" }];
  });
}
function revealChangedFields(changes, marks, motion) {
  for (const change of changes) {
    motion.cue(marks.get(change.key), { opacity: [0.5, 1] }, 140);
  }
}
```

Call only for matching identity and accepted revision, after rendering the new labels. Use the existing JSON equality behavior that ignores object-key order but preserves array order. **Check:** Nested changes, reordered keys, deletion, stale acknowledgement and reduced motion.

## 20 · Show which decisions remain in a batch

**Trigger:** An action in the current approval revision becomes valid or invalid. Add a compact visual segment for each action in document order and a localized reviewed count. Approve and Reject have equal weight. A complete row still requires an explicit submission.

```js
function markReviewedChoice({ index, sameRevision, old, current, segments, motion }) {
  if (!sameRevision || current[index] === old[index]) return;
  const from = current[index] ? "1 0" : "1 1";
  const to = current[index] ? "1 1" : "1 0";
  motion.cue(segments[index], { scale: [from, to] }, 130);
}
const reviewedCount = (valid) => valid.filter(Boolean).length;
```

Center marks on the associated choices, without relying on color. Reset from the server revision. **Check:** Invalid edits, partial completion, revision replacement, keyboard focus and one decision per action.

## 21 · Keep the same JSON field in view after Format

**Trigger:** Formatting a valid editable document, when a selection can map by structural token path. Map before replacing text and dispatch the new document and selection together. Ask CodeMirror to scroll only its editor pane to the nearest visible position. Then cue the line gutter. Native fallback preserves readability if the mapping cannot be trusted.

```js
function formatAtSelection({ view, EditorView, formatted, mappedOffset, findMark, motion }) {
  if (mappedOffset == null || view.state.readOnly) return;
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: formatted },
    selection: { anchor: mappedOffset },
    effects: EditorView.scrollIntoView(mappedOffset, { y: "nearest" }),
  });
  view.requestMeasure({
    read: () => findMark(view, mappedOffset),
    write: (mark) => motion.cue(mark, { opacity: [1, 1, 0] }, 600),
  });
}
```

**Check:** Long document, nested objects with repeated keys, arrays, invalid JSON and read-only editor. The surrounding review surface stays still when the editor scrolls.

## 22 · Explain blocked notification permission

**Trigger:** While Preferences is open, a real permission request changes to denied. Show the blocked description and recheck action immediately. If the removed switch owned focus, focus the recheck action with `preventScroll`. Reveal a short underline once. Skip the cue on initial hydration.

```js
function showPermissionRecheck({ panelOpen, becameBlocked, hadFocus, recheck, line, motion }) {
  if (!panelOpen || !becameBlocked || !recheck?.isConnected) return;
  if (hadFocus) recheck.focus({ preventScroll: true });
  motion.cue(line, { scale: ["0 1", "1 1"] }, 150);
}
```

**Check:** Denied, dismissed, already blocked and a permission change while the panel is closed. Keep notification controls actionable and avoid relying on color for permission state.

## 23 · Acknowledge a slow appearance or language request

**Trigger:** A user-initiated save remains pending past 180 ms. Show a stationary line in the existing toolbar slot. The control has the real pending state immediately. Clear on response, route changes and newer revisions. Apply the new palette or document direction atomically.

```css
.preferencePending { opacity: 0; pointer-events: none; }
.preferenceSlot[data-slow="true"] .preferencePending { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .preferencePending { transition: opacity 90ms ease-out; }
}
```

```js
function scheduleSlowCue({ isCurrent, setSlow, threshold = 180 }) {
  const timer = setTimeout(() => {
    if (isCurrent()) setSlow(true);
  }, threshold);
  return () => clearTimeout(timer);
}
```

The caller clears `data-slow` on settled state and cancels its timer before starting another request. **Check:** A fast save never flashes the line. Failure and overlapping toggles preserve the current valid settings and the normal error.

## 24 · Locate an existing MCP registration

**Selected proposal. Trigger:** The server reports a duplicate that the current account can already see. Confirm identity through the authorized list and normalized endpoint. Show “Show existing” beside the error. Keep entered values and avoid a new network request to the endpoint. On explicit activation scroll only the owning list and focus the existing row. URL text stays LTR.

```js
function showExistingAgent({ authorizedId, rowsById, scrollWithinList, motion }) {
  const row = rowsById.get(authorizedId);
  if (!row?.isConnected) return;
  scrollWithinList(row); // Use the list owner and honor reduced motion.
  row.focus({ preventScroll: true }); // The row uses tabIndex=-1.
  motion.cue(row.querySelector(".duplicateMark"), { opacity: [1, 1, 0] }, 680);
}
```

**Check:** Same normalized endpoint, forbidden match, hidden row and server race. Keep the original form draft. The cue exposes only data already visible to the account.

## 25 · Carry a newly saved Chaser name into the list

**Trigger:** Confirmed local or service-backed registration of a new ID. Measure the input label before closing and the existing name in the inserted row after commit. Cue a thin stroke beneath that name, with bounded scale. The actual text stays readable. This effect acknowledges registration only. Deployment remains a separate status.

```js
function markCreatedAgent({ createdId, rowId, inputWidth, name, line, motion }) {
  if (createdId !== rowId || !name?.isConnected || inputWidth <= 0) return;
  const width = name.getBoundingClientRect().width;
  if (!width || name.scrollWidth > name.clientWidth + 1) return;
  const ratio = Math.max(0.75, Math.min(1.25, inputWidth / width));
  motion.cue(line, { scale: [`${ratio} 1`, "1 1"], opacity: [0.8, 0] }, 220);
}
```

**Check:** Long names, validation error, duplicates, reload, deleted row before paint and reduced motion. Run at most once per accepted registration and leave provisioning state unaffected.
