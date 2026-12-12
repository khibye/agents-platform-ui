---
name: tact-controls
description: Choose Ace action buttons, utility glyphs, accessible form controls and stable pagination for dense settings lists.
---

# Controls and dense lists

Choose by consequence and context. Use the shared `taskButton` class with a tone for text actions. Its 6px corners, short color transitions, hover, enabled press and focus treatment should stay consistent across forms and dialogs.

| Intent | Treatment |
| --- | --- |
| Create or save | `primary`, filled accent |
| Secondary explicit action | `outline` |
| Cancel | `quiet` |
| Confirm deletion | `danger`, restrained rose line and ink |
| More, collapse, search, replace logo | Compact stationary Lucide glyph with localized accessible name |

```jsx
<button type="button" className="taskButton" data-tone="quiet"
  onClick={cancel}>{cancelLabel}</button>
<button type="submit" className="taskButton" data-tone="primary"
  disabled={!valid || saving}>{saveLabel}</button>
<button type="button" className="ico" aria-label={replaceLabel}
  data-hint={replaceLabel} onClick={chooseLogo}>
  <ImagePlus aria-hidden="true" />
</button>
```

- Keep utility glyphs inside existing surfaces transparent and borderless through hover, press and dismissal. Gently increase stroke and use `--utility-emphasis-ink` for contrast. Avoid chip fills, shadows, translation, scaling or pointer tracking. Keep Send and Stop in their established shared circular treatment.
- Preserve a visible 2px keyboard focus ring and forced-color cues. Make coarse-pointer targets at least 44px without enlarging the artwork. Offer touch access without hover. Place tips near triggers. Native disabled controls block activation. Guard handlers explicitly when using `aria-disabled`.
- Keep submit geometry and color steady during discovery or image decoding. Guard submission while pending, prevent duplicate writes, retain retryable input on failure and acknowledge only a confirmed result. Confirm deletion by naming the target and consequence, focusing Cancel first.
- Use persistent labels and actionable inline errors. Make a switch's title and description activate the same input. Associate numeric help through `aria-describedby` outside the label. Reserve logo preview and compact action slots so fields and footer stay fixed through add, replace and remove.

## Align collections

Show the tool index beside one details panel, stacking on narrow screens. Use a thin leading marker and stronger selected label. Keep tool rows transparent. Give each check or dash a tool-specific accessible name. Keep admin rows equal in height and centered between aligned dividers. Place the permanent creator first with no remove control.

Reuse `AgentPager` for tools and admins. Page five rows independently, show the localized range, disable unavailable directions and hide a redundant pager. Reserve equal space on short final pages so adjacent footers align. Use zero-based offsets internally.

```js
const lastStart = Math.floor(Math.max(0, total - 1) / agentPageSize) * agentPageSize;
const start = Math.min(requestedStart, lastStart);
const end = Math.min(start + agentPageSize, total);
const visible = rows.slice(start, end);
```

Test 0, 1, 5 and 6 rows. Adding a grant reveals its page. Removing the sole item on page two returns to page one and moves focus to a remaining action or the input. Verify with keyboard, touch, both directions and both themes.

## Design purpose and action states together

| State | Visual and semantic contract |
| --- | --- |
| Resting | Stable box, readable type and a role appropriate to the consequence. Use one visually dominant submit action per form. |
| Hover | Use a controlled surface or ink change. A compact glyph strengthens its ink and stroke. |
| Press | Give immediate acknowledgement while keeping the target usable. Preserve a stable outer hit area. |
| Keyboard focus | Keep a high-contrast focus cue even where pointer hover is deliberately transparent. |
| Busy | Preserve the caption width, placement and tone. Announce work where it provides context. Lock repeat writes at the handler. |
| Unavailable | Block the action in the handler and expose the prerequisite nearby. |
| Failed | Preserve the draft and provide an actionable inline message. Return focus to the field when the error belongs there. |
| Confirmed | Update the intended state only after acknowledgement. Use a temporary notice when the user needs confirmation or Undo. |

Use the one shared treatment for common actions. A feature-level primary button can have a distinct finish when the action carries the page. Keep its geometry, states and focus semantics consistent with the base button and scope its overrides to that action. For example, a Create Chaser variant can pair a paired-theme accent surface with a leading plus and a distinct hover edge while the Edit Chaser submit and toolbar commands continue to use their shared treatments.

For a form that needs to preserve the focused target during a short in-flight check, `aria-disabled` provides semantics while the synchronous guard prevents a repeat click or Enter. Native `disabled` is suitable for a prerequisite that makes the action unavailable.

```jsx
function SaveSettings({ blocked, persist, t }) {
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (blocked || submitting.current) return;

    submitting.current = true;
    setError(false);
    setPending(true);
    try {
      await persist();
    } catch {
      setError(true);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending}>
      <button type="submit" className="taskButton" data-tone="primary"
        disabled={blocked} aria-disabled={pending || undefined}>
        {t("save")}
      </button>
      {error && <p role="alert">{t("saveFailedRetry")}</p>}
    </form>
  );
}
```

## Preserve grouping, focus and recovery

- Place persistent field labels above inputs or associate a visible label with a native switch. Set `aria-expanded` and `aria-controls` on a disclosure. Make its closed content inert. A tooltip supplements a meaningful name and exposes no essential instructions by itself.
- Keep a stable text direction for email, endpoint and mixed-direction examples. Preserve Enter handling for the active form and use `type="button"` on search, pagination, logo and disclosure buttons inside the form.
- Use a confirmation dialog for destructive changes. State the target and effects, focus the quiet Cancel action first and keep the action guarded until acknowledgement. Returning from a dismissed dialog restores focus to its opener or the nearest remaining action.
- An undo notice keeps its actionable time while used. Archive success expires after five idle seconds and pauses while hovered or keyboard-focused. Treat errors as actionable and keep the retry path or error until dismissal. Give Undo a stronger text and underline treatment without a filled chip.
- Numeric and pagination controls use actual bounds. Clamp after server updates, maintain a correctly localized range and keep adjacent sections lined up. A permanently empty list needs an empty state, while a newly full page needs a visible range and directional actions.
- Test a rapid double-click, Enter while pending, Escape, outside dismissal where supported, refocus, removal of an active item, delayed success and failed saves. Confirm the request count. Check Tab and touch at narrow widths. A control that looks disabled still needs a guarded handler.
