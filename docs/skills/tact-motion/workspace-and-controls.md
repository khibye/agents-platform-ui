# Motion recipes 01–13

These proposals use the [main playbook](SKILL.md) for the shared motion scope, interruption and reduced-motion behavior. Call each example from the stated event after the corresponding DOM commit unless otherwise noted. Decorations are hidden from assistive technology and ignore pointer events. Every feature needs a fully functional static rendering before adding its cue.

## 01 · Unfold Manage workspace

**Trigger:** A native disclosure opens or closes. Animate its contents and keep its summary anchored. For custom disclosures use the grid example in the playbook. Native disclosure remains functional where intrinsic size animation is unsupported.

```css
@media (prefers-reduced-motion: no-preference) {
  @supports selector(details::details-content) and (interpolate-size: allow-keywords) {
    .resourceMenu { interpolate-size: allow-keywords; }
    .resourceMenu::details-content {
      block-size: 0;
      overflow: clip;
      transition: block-size var(--motion-fast, 160ms) ease-out,
        content-visibility var(--motion-fast, 160ms) allow-discrete;
    }
    .resourceMenu[open]::details-content { block-size: auto; }
    .resourceMenu:focus-within:has(:focus-visible)::details-content { transition: none; }
  }
}
```

**Check:** Reverse twice and Tab into the contents immediately. No focused link is hidden by the clipping.

## 02 · Mark the originating Recent row on Back

**Trigger:** Browser Back returns to the originating route entry. Remember its selected chat ID in memory. Call after normal scroll restoration. If the row reordered, point to its actual new position only when visible.

```js
function markRecentReturn({ type, entryKey, origins, marks, viewport, motion }) {
  if (type !== "POP") return;
  const line = marks.get(origins.get(entryKey));
  if (!line) return;
  const mark = line.getBoundingClientRect();
  const bounds = viewport.getBoundingClientRect();
  if (mark.bottom < bounds.top || mark.top > bounds.bottom) return;
  motion.cue(line, { opacity: [0.8, 0.8, 0] }, 520);
}
```

**Check:** Open a chat, change the order, go Back. Missing and offscreen rows cause no cue or second scroll.

## 03 · Explain a search match on focus

**Trigger:** Search can map normalized offsets to whole graphemes in the original. Render the range using JSX text nodes. Use a static underline with stronger keyboard emphasis. Preserve complete names, slash-separated paths, and independent message direction.

```jsx
function MatchText({ title, match }) {
  if (!match) return <bdi>{title}</bdi>;
  const [start, end] = match; // Original string offsets at grapheme boundaries.
  return <bdi>
    {title.slice(0, start)}
    <span className="searchMatch">{title.slice(start, end)}</span>
    {title.slice(end)}
  </bdi>;
}
```

```css
.searchMatch { text-decoration: underline 1px; text-underline-offset: 0.18em; }
button:focus-visible .searchMatch { text-decoration-thickness: 2px; }
@media (prefers-reduced-motion: no-preference) {
  .searchMatch { transition: text-decoration-thickness var(--motion-fast, 160ms); }
}
```

**Check:** Match an accented title, emoji family and an ancestor in Hebrew. Ambiguous offsets leave the title intact. No HTML comes from a search query.

## 04 · Indicate more destinations in a short Pages menu

**Trigger:** The Pages menu opens or scrolls, with further entries offscreen. Read its real scroll range on open, scroll and resize. Place an edge mark in reserved padding.

```js
function getMenuEdges(menu) {
  const remaining = menu.scrollHeight - menu.clientHeight - menu.scrollTop;
  return { above: menu.scrollTop > 1, below: remaining > 1 };
}
```

```css
.pagesEdge { pointer-events: none; opacity: 0; }
.pagesEdge[data-visible="true"] { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .pagesEdge { transition: opacity 120ms ease-out; }
}
```

**Check:** In a short viewport, indicators never overlap a label or move focus. A menu that fits shows no marks.

## 05 · Explain a future Orchestration sample

**Trigger:** Only if a sample plan is added to the Orchestration preview. The current screen describes an upcoming feature. An optional disclosure could show a bracket joining inputs to a briefing, with written explanation. Keep the preview label and static step numbers.

```css
.planBracket { inset-inline-start: 0; opacity: 0; pointer-events: none; }
.planBracket:dir(rtl) { scale: -1 1; }
.planExample[data-explained="true"] .planBracket { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .planBracket { transition: opacity var(--motion-fast, 160ms); }
}
```

**Check:** The trigger reports its expanded state. The explanation works without the bracket. No agent or tool is invoked by inspecting it.

## 06 · Cue a touch hold before dragging

**Trigger:** The existing 240 ms hold recognizer still owns a coarse-pointer gesture. During its last 150 ms, show a short stroke beside the stationary source. Render the stroke initially transparent. Move remains available from More.

```js
function hintTouchHold(stroke, stillHolding, motion) {
  const timer = setTimeout(() => {
    if (!stillHolding()) return;
    motion.cue(stroke, [
      { opacity: 1, scale: "1 0" },
      { opacity: 1, scale: "1 1" },
    ], 150);
  }, 90);
  return () => {
    clearTimeout(timer);
    motion.cancel(stroke);
  };
}
```

Run cleanup on pan, pointer up, cancel, activation and unmount. **Check:** Quick taps, ordinary scrolling and cancelled holds never show a completed stroke. Gesture activation still works with motion reduced.

## 07 · Mark a real resize limit

**Trigger:** Input first requests a value beyond the actual History size limit. Clamp the real separator separately and re-arm only after moving away from the limit.

```js
function indicateLimit({ requested, min, max, previous, vertical, mark, motion }) {
  const edge = requested < min ? "min" : requested > max ? "max" : null;
  if (edge && edge !== previous) {
    motion.cue(mark, { scale: ["1 1", vertical ? "2 1" : "1 2", "1 1"] }, 180);
  }
  return edge;
}
```

**Check:** Both limits with pointer and keyboard. Direct tracking stays responsive and the accessible value reports the clamped size.

## 08 · Explain the changed folder-path suffix

**Selected proposal. Trigger:** A different destination is selected in Move chat or Move folder. Compare IDs, keep the common prefix still, and mark the first new component. Moving up marks the last retained segment. Browsing and filtering leave the previous selection alone.

```js
function markFolderChoice(previous, next, marksByFolderId, rtl, motion) {
  if (previous.at(-1)?.id === next.at(-1)?.id || !next.length) return;
  const changed = next.findIndex((part, index) => part.id !== previous[index]?.id);
  const part = changed < 0 ? next.at(-1) : next[changed];
  const origin = rtl ? "right" : "left";
  motion.cue(marksByFolderId.get(part.id), [
    { transformOrigin: origin, scale: "0 1" },
    { transformOrigin: origin, scale: "1 1" },
  ], 160);
}
```

**Check:** Identically named folders, moving to parent, filtered selection and 320 px Hebrew. Keep the full path and explicit confirmation.

## 09 · Flag a stale folder deletion review

**Trigger:** A server conflict returns a different recursive deletion scope. Compare the scope token even if visible counts match. Replace the normal entrance with immediate fresh counts and persistent explanatory text.

```js
function markRevisedScope({ recursive, conflict, before, after, mark, motion }) {
  if (!recursive || !conflict || !before || !after || before.scope === after.scope) return;
  motion.cue(mark, { scale: ["0.3 1", "1 1"] }, 170);
}
```

**Check:** Another tab changes contents while keeping the same count. The user reviews and confirms the new scope independently.

## 10 · Acknowledge the original draft after queue edit

**Selected proposal. Trigger:** Save or Cancel actually restores a nonempty draft in the same chat. Use the reserved hint area and a separate polite status. Keep the textarea and selection mounted. A real conflict gets priority.

```js
function showRestoredDraft({ sameChat, restored, conflict, text, rule, t, motion }) {
  if (!sameChat || !restored || conflict || !text.trim()) return null;
  motion.cue(rule, { scale: ["0 1", "1 1"] }, 160);
  return t("chat:queue.draftRestored");
}
```

If the text is transient, cancel its timer on chat change or conflicting feedback. **Check:** Draft with a selection, Save, Cancel, conflict and rapid second edit. Draft and caret survive.

## 11 · Distinguish a held queue from its still-running answer

**Trigger:** Confirmed pause or resume changes queued delivery while the current reply may remain active. Animate a small underline only within the queue. Render a saved paused state directly on hydration.

```css
.queueHoldRule { scale: 0 1; transform-origin: left; }
.queueHoldRule:dir(rtl) { transform-origin: right; }
.queue[data-paused="true"] .queueHoldRule { scale: 1 1; }
@media (prefers-reduced-motion: no-preference) {
  .queue[data-hydrated="true"] .queueHoldRule { transition: scale 160ms ease-out; }
}
```

**Check:** Pause, resume, and reload retain a readable label and do not change the current answer's activity.

## 12 · Distinguish Stop requested from Stopped

**Selected proposal. Trigger:** A running run has an outstanding stop request. Set localized “Stopping…” immediately. Fade a stationary dash once and preserve the command slot. Keep the label until actual resolution. A timeout cannot confirm cancellation.

```js
function stopFeedback({ runId, previousRunId, stopping, wasStopping, dash, t, motion }) {
  if (!stopping) return null;
  if (runId === previousRunId && !wasStopping) {
    motion.cue(dash, { opacity: [0, 1] }, 120);
  }
  return t("chat:run.stopping");
}
```

**Check:** Slow result, rejection, timeout, reconnect and changed run. Only confirmed server state communicates Stopped.

## 13 · Explain a reorder interrupted by an authority conflict

**Trigger:** Another tab changes a queue during drag and a conflict is confirmed. Restore authoritative order, then mark the surviving source in that order. If it is gone or offscreen, cue the heading. Companion text explains cancellation.

```js
function markQueueConflict({ conflict, gesture, chatId, marks, heading, isVisible, motion }) {
  if (!conflict || gesture.chatId !== chatId) return;
  const mark = marks.get(gesture.sourceId);
  const target = mark?.isConnected && isVisible(mark) ? mark : heading;
  motion.cue(target, { opacity: [1, 1, 0] }, 640);
}
```

**Check:** Removed source, Escape, local acknowledgement and confirmed remote conflict. Ordinary cancellation must not show the conflict cue.
