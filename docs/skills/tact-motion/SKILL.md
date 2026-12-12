---
name: tact-motion
description: Design and verify Tact motion offline. Includes a 25-pattern catalog and examples for anchored scrolling, chat switches, disclosure, reflow and interruption.
---

# Tact motion playbook

Use this skill for movement, loading handoffs, transition timing, focus and scroll continuity. Tact has a pinned composer, a transcript, History and page navigation. Workspace also holds Recent chats, Preferences and Connected systems. A transition must help users follow a change on one of those surfaces. It must work in Hebrew and English, with pointer, touch and keyboard input.

The companion recipes carry forward all 25 Astra proposals. Each says when to activate the pattern, what to implement and what to test.

- [Patterns 01–13 · Workspace, History, folders and composer](workspace-and-controls.md)
- [Patterns 14–25 · Reading, approval, Preferences and Connections](reading-and-review.md)

The December audit is a record of ideas. Its old route and component names are historical. The selected proposals were 08, 10, 12, 19 and 24 for initial consideration and 15 and 17 for prototyping. The rest remain optional. Read the current code and tests before deciding whether a behavior is already present. The examples in this playbook illustrate implementation, with separate acceptance checks for any change that ships.

## Choose motion by the relationship

| User needs to see | Use | When to skip |
| --- | --- | --- |
| A peer chat or destination replaced another | Brief local crossfade, with a restrained offset if the relationship is directional. Keep navigation and the composer steady. | Initial load, deep link without prior content, or reduced motion. |
| A button opens its own secondary surface | An inline disclosure or an anchored modal if it owns focus. Reverse toward the same origin. | The opener lacks measurable geometry or the effect would obscure the focused item. |
| One thing persists between two views | A bounded shared element or FLIP on a visual child with the same stable ID. | The identity is uncertain or the effect distorts readable content or controls. |
| Content arrives above the reader | Restore a keyed visible anchor immediately. An optional stationary cue can explain the boundary. | Skip travel while the user is reading away from the bottom or a current gesture owns scroll. |
| User sends from elsewhere in a thread | Move the existing content toward the live edge along one interruptible trajectory. | Skip replay on background acknowledgement, reload and history navigation. |
| An operation becomes pending, complete, denied or stale | Stationary cue attached to the corresponding state. Keep meaningful text and status semantics. | Skip ornamental cycles and per-token announcements. Never wait for motion before applying state. |

These choices synthesize Material's fade, fade-through, shared axis and container transform patterns, Apple HIG guidance on purposeful and optional motion, Nielsen Norman Group guidance on brevity and attention, and browser guidance on compositor cost and scroll anchoring. Choose the smallest pattern that explains the relationship.

## Timing and visual budget

- Use shared duration and easing tokens. Starting points are 160 ms for feedback, 180 ms for an interaction, and about 220 ms for a reveal. Take the current values from the checkout. Use quick-out easing for a settling cue, a softer departure for an exit, and a continuous curve for a reversal.
- A recurring hover can be a 100–160 ms opacity or color change. Keep the hit area, text baseline and focus ring fixed. Reserve space for either state of an icon, label or count, including its longest supported translation.
- A chat handoff can start around 150–220 ms with a few pixels of travel. An explicit send from further away can take longer, with a finite cap and interruption. Keep real pending, success and error states independent of these timings.
- Prefer transform, translate, scale and opacity for local decoration. Real disclosures may need layout. Batch geometry reads before writes and confine reflow to the component. Avoid measuring each response token, permanent layer promotion and full-pane filter effects.
- Use fine-pointer hover only where it helps. Keep the keyboard focus indicator through motion. Use logical start/end for directional UI and respect the independent direction of a message or code sample.
- Implement the reduced-motion result first. Skip spatial animation and smooth scrolling in both CSS and JavaScript. Closed content stays closed, final labels stay visible, and focus and scroll still resolve. Use semantic text and native focus in forced colors. Unsupported optional APIs must leave the same result.

## Shared one-shot cue for the recipes

Create one scope per mounted feature or visual transaction. These helpers act on non-interactive decoration or a visual child within a stable hit area. Text and controls remain available. Use an existing app helper when it already implements the behavior.

```js
function createMotionScope() {
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const forcedColors = matchMedia("(forced-colors: active)");
  const animations = new Map();

  function cancel(node) {
    animations.get(node)?.cancel();
    animations.delete(node);
  }

  function cancelAll() {
    for (const node of animations.keys()) cancel(node);
  }

  function enabled() {
    return !document.hidden && !preference.matches && !forcedColors.matches;
  }

  function cue(node, frames, duration = 160) {
    if (!node?.isConnected || !enabled() || !node.animate) return null;
    cancel(node);
    const animation = node.animate(frames, { duration, easing: "ease-out" });
    animations.set(node, animation);
    const clear = () => {
      if (animations.get(node) === animation) animations.delete(node);
    };
    animation.finished.then(clear, clear);
    return animation;
  }

  preference.addEventListener("change", cancelAll);
  forcedColors.addEventListener("change", cancelAll);
  document.addEventListener("visibilitychange", cancelAll);

  function dispose() {
    cancelAll();
    preference.removeEventListener("change", cancelAll);
    forcedColors.removeEventListener("change", cancelAll);
    document.removeEventListener("visibilitychange", cancelAll);
  }

  return { cue, cancel, cancelAll, dispose, enabled };
}
```

Create this scope in a React effect and dispose it on cleanup. Cancel the previous cue on thread or revision change even if the component remains mounted. Base CSS represents the settled state. An animation uses no persistent fill, so cancellation cannot leave a row displaced.

## Disclosure and measured reflow

Keep the trigger mounted with `aria-expanded` and `aria-controls`. On close, restore focus to the trigger if it was inside the panel and make the closed content inert. Put padding inside the clipped wrapper.

```jsx
<>
  <button aria-expanded={open} aria-controls={panelId} onClick={toggle}>
    {label}
  </button>
  <div id={panelId} className="reveal" data-open={open} inert={!open}>
    <div className="revealClip"><div className="revealBody">{children}</div></div>
  </div>
</>
```

```css
.reveal { display: grid; grid-template-rows: 0fr; }
.reveal[data-open="true"] { grid-template-rows: 1fr; }
.revealClip { min-block-size: 0; overflow: clip; }
@media (prefers-reduced-motion: no-preference) {
  .reveal { transition: grid-template-rows var(--motion-reveal, 220ms) ease-out; }
}
```

An open panel whose content changes needs another measurement. Capture the shell's painted size before the update, then measure the naturally sized inner content after commit. Capture the painted size before cancelling a prior animation so reversals remain continuous. This example assumes the shell has no vertical padding or border.

```js
function playHeightChange({ shell, content, previousHeight, motion }) {
  const nextHeight = content.getBoundingClientRect().height;
  if (Math.abs(previousHeight - nextHeight) < 1) {
    motion.cancel(shell);
    return;
  }
  motion.cue(shell, [
    { blockSize: `${previousHeight}px` },
    { blockSize: `${nextHeight}px` },
  ], 220);
}
```

The shell returns to its intrinsic size. If a ResizeObserver is needed, observe inner content and write only to the outer shell. Defer size-changing writes out of the observer callback so it does not react to its own update. Preserve the focused item and the list's position.

## Scroll and chat transitions

Keep choreography at the feature boundary. Identify the stable thread ID, run ID, request ID and route key before acting on an event.

- **Explicit Send:** Capture the live edge or retained turn before inserting the accepted message. Start automatic travel only for an active explicit send/steer intent, including a short bottom-aligned transcript with zero scroll range. A resize or streamed delta should adjust the current target without restarting the animation or forcing a competing synchronous scroll. Wheel, touch, keyboard navigation and a new thread interrupt the movement. A failed send does not create a message or timestamp.
- **Chat switch:** Start from visible chat content and keep History and the shell steady. Let a persistent transition owner blend out the old transcript and reveal the ready replacement. When a response is delayed, give the real loading state reserved space. Make any exiting visual layer inert and non-interactive. Rapid route changes supersede the previous handoff. Back restores the saved pane and focus state.
- **Edit:** Keep the draft during the request. Once the server accepts the edit, transition the changed transcript around the edited message or nearest retained turn. Unaffected messages and controls retain their anchors. Keep errors readable and focus restoration intact when the new revision has fewer turns.
- **Pagination:** Snapshot a keyed visible row and its offset inside the scroller before the request. After the accepted page commits, apply only the remaining offset delta. Account for any native scroll anchoring already applied. Do not animate this correction.
- **Explicit navigation:** Jump to latest and rail markers move only the transcript. Check reduced motion before programmatic smooth scroll. A zero-distance operation emits no scroll event, so arrival logic needs the immediate path too. User interruption cancels an arrival cue without trapping focus.

```js
function preserveAnchor(scroller, row, beforeTop) {
  if (!row?.isConnected || !scroller.contains(row)) return;
  const afterTop = row.getBoundingClientRect().top -
    scroller.getBoundingClientRect().top;
  scroller.scrollTop += afterTop - beforeTop;
}

// Before update
const previousTop = row.getBoundingClientRect().top -
  scroller.getBoundingClientRect().top;
// After the accepted commit and identity check
preserveAnchor(scroller, rowsById.get(rowId), previousTop);
```

For a row reorder, capture old positions by stable ID, commit the authoritative order, read the ending positions, and apply the inverse translation to visual children. The DOM and hit-testing already represent the new order.

```js
function settleRows(rowsById, oldRects, motion) {
  const deltas = [...rowsById].flatMap(([id, row]) => {
    const before = oldRects.get(id);
    if (!before) return [];
    const after = row.getBoundingClientRect();
    return [{ row, x: before.x - after.x, y: before.y - after.y }];
  });
  for (const { row, x, y } of deltas) {
    if (Math.hypot(x, y) < 1) continue;
    motion.cue(row.querySelector(".rowVisual"), [
      { translate: `${x}px ${y}px` }, { translate: "0px 0px" },
    ], 180);
  }
}
```

View Transitions are an optional enhancement. Feature-detect the API, name only the participating region and keep a synchronous fallback. Keep network requests out of the snapshot callback. Prefer a local layer for chat views and nested scrollers. Live focus always belongs to the current route.

## Explicit send glide

The transcript has one scroll owner. After an accepted explicit send and the React layout commit, start the following finite glide from the currently displayed position. Arrange for user gestures, a newer intent or leaving the chat to call the returned cleanup. Update the target as content grows while the glide owns the viewport. Use the app's follow behavior after releasing it. A short, bottom-aligned transcript has no scroll distance. In that case use the inverse translation example for retained visual rows, captured before and after the commit.

```js
function glideToLatest(pane, motion, release) {
  const latest = () => Math.max(0, pane.scrollHeight - pane.clientHeight);
  const from = pane.scrollTop;
  const distance = latest() - from;
  if (!motion.enabled() || distance <= 1) {
    pane.scrollTop = latest();
    release();
    return () => {};
  }

  const duration = Math.max(150, Math.min(340, distance * 0.3));
  let previousTime;
  let previousWeight = 0;
  let frame;
  function advance(now) {
    previousTime ??= now;
    const fraction = Math.min(1, (now - previousTime) / duration);
    const weight = 1 - (1 - fraction) ** 3;
    const step = (weight - previousWeight) / (1 - previousWeight);
    const current = pane.scrollTop;
    if (!motion.enabled()) {
      pane.scrollTop = latest();
      release();
      return;
    }
    pane.scrollTop = current + Math.max(0, latest() - current) * step;
    previousWeight = weight;
    if (fraction < 1) frame = requestAnimationFrame(advance);
    else release();
  }
  frame = requestAnimationFrame(advance);
  return () => cancelAnimationFrame(frame);
}
```

The caller releases the scroll owner when it cancels, and invalidates old acknowledgements by chat and request ID. Measure multiple successive frames after send. Delayed finals and background sends must not take control from a reader. If the scroll range clamps, preserve the visible turn with measured inverse translation rather than fighting the browser's bounds.

## Route handoff, accepted edit and focus return

Render previous and next visual layers inside the existing transcript region during a meaningful change. Keep the old layer inert, hidden to assistive technology and free of duplicate DOM IDs. A clone must also strip functional controls, ID references and any audio/video playback. A single persistent controller can coordinate chat selection, archive/restore, delete fallback and accepted edit replacement. Prefer separate rendered data keyed to a visual revision over cloning when the child has complex focus wiring.

```css
.threadTransition { position: relative; overflow: clip; }
.threadExit { position: absolute; inset: 0; pointer-events: none; }
@media (prefers-reduced-motion: no-preference) {
  .threadExit { animation: thread-leave 160ms ease-in both; }
  .threadEnter { animation: thread-enter 200ms ease-out both; }
}
@keyframes thread-leave { to { opacity: 0; } }
@keyframes thread-enter {
  from { opacity: 0; translate: 0 5px; }
  to { opacity: 1; translate: 0 0; }
}
```

Commit the new route or acknowledged revision first. For chat navigation, restore the new thread's scroll before its first visible paint. For an edit, restore the anchor in the new revision around the accepted message or its nearest retained predecessor. If there is no destination yet, use the normal loading/empty state at the same size and cancel pending animation when a newer destination supersedes it. An exit effect is visual only. Do not make it responsible for successful navigation or edit completion.

For Cancel, discard any unsent edit and restore the original edit trigger if the user has not moved focus to a different durable control. For Save, restore focus only after acknowledgement and only if the user has not moved to a different feature. After archive/delete, use the logical neighbour or empty Chats action if the previous trigger no longer exists. Do not focus a cloned control or a retired row.

```js
function restoreSafeFocus({ formerView, target, fallback, removedOrHidden }) {
  const active = document.activeElement;
  const inside = active && formerView?.contains(active);
  if (active !== document.body && !inside && !removedOrHidden) return;
  const next = target?.isConnected ? target : fallback;
  if (!next?.isConnected || next.closest("[inert]")) return;
  next.focus({ preventScroll: true });
}
```

Call only after the relevant commit. Determine removedOrHidden from the **formerly owned** focus target. The next control must actually be available. Dialog dismissal should restore to the opener immediately when possible, and ordinary archive feedback can announce status without focusing the toast.

## Verify the in-between frames

1. Capture before, intermediate and final geometry on browser animation frames. Use fixtures to hold real acknowledgement or loading boundaries. Compare the fixed sidebar and composer, a retained turn, and the changing region in the owning coordinate space.
2. From a long chat, explicit Send should move several frames toward the bottom. From a short chat, the existing turns should reflow steadily. Archive, delete, search, Back and edit should move only the intended surfaces. A failed edit keeps its draft and accessible error.
3. Assert the same final focus, scroll, content, authorization and route with reduced motion. For anchor preservation, assert both message ID and visual top with the existing one-pixel tolerance.
4. Exercise rapid reversal, a second route change mid-flight, a late result, focus during exit and an OS preference change while a cue is running. Use disposable data and separate test ports for mutations.
5. Test English and Hebrew, both themes, desktop and short touch viewports, keyboard-only, classic scrollbars, forced colors and reduced motion. Record what was exercised and any unsupported case. Syntax checking a recipe is separate from app acceptance testing.
