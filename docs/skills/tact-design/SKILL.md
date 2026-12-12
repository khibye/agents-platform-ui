---
name: tact-design
description: Design Ace screens with the approved Workspace composition, typography, semantic palette, responsive navigation and bidirectional layout.
---

# Design and layout

Preserve the approved welcome composition. Workspace opens first, with Start a chat and Orchestration as the primary choices and Recent chats below. Avoid duplicate New chat or resume actions, ornamental badges, repeated headings and explanations of obvious controls. Keep future capabilities clearly identified. Give each surface a clear title, a primary decision and contextual secondary actions.

## Build depth with the shared palette

Use Inter for reading and controls, Fraunces for editorial titles and tabular figures for changing counts. Retain generous reading space, compact navigation, soft nested corners and quiet dividers. Use plum accents sparingly. These reference values belong in the theme.

| Role | Light | Dark |
| --- | --- | --- |
| `--surface-frame` | `#f4edea` | `#17161a` |
| `--surface-canvas` | `#fffcf8` | `#242127` |
| `--surface-panel` | `#f4edef` | `#30282f` |
| `--surface-raised` | `#fffaf7` | `#3a3038` |
| `--text-primary` | `#382e34` | `#f3eff4` |
| `--text-accent` | `#745c72` | `#edccdf` |

Carry one viewport-aligned `--workspace-ambient` gradient behind the toolbar, desktop Pages rail and canvas surround. Keep the rounded `--workspace-canvas` distinct. Light mode should feel warm and ivory. Dark mode keeps the same layers with subtle blush illumination. Use the anchored peach and rose treatment of `--workspace-feature-surface` on the Chaser editor and Orchestration diagram, so changing height never stretches the color.

```css
.agentSummary {
  background: var(--workspace-feature-surface);
  color: var(--text-primary);
  font-family: var(--font-interface);
}
.agentSummary small { color: var(--text-secondary); }
.agentSummary output { font-variant-numeric: tabular-nums; }
```

Define new shared roles in matching light and dark files under `web/src/ui/theme/tokens`. Put a whole theme-dependent shadow or gradient there. Keep breakpoints, layout and measured distances local. Preserve the import order in `ui/theme/styles.js` and the independent startup palette.

## Place controls in both directions

- Reserve a 66px desktop Pages rail at inline-start. At 820px and below, open a compact labeled menu from that edge. Show the current destination, allow independent scrolling and return focus on dismissal.
- Mirror directional chevrons, active markers, branch guides and pagination. Keep History collapse at inline-start and reopen at the same point. Hold the language control steady across switches. Preserve physical user-message alignment and the orientation of ordinary symbols.
- Pair English and Hebrew copy, including errors and accessible names. The app is Ace in English and אס in Hebrew. The single-system specialist is a Chaser or צ׳ייסר, with Chasers and צ׳ייסרים as plurals. Use logical spacing and isolate mixed content with `<bdi dir="auto">{name}</bdi>`. Keep abbreviated ages left-to-right. Preserve original message text when changing locale.

Compare both themes and directions on desktop and narrow touch screens. Check long titles, mixed paths, keyboard focus, forced colors and classic scrollbars. Inspect the toolbar seams and welcome layout alongside the changed screen.

## Use the right surface for the task

| Surface | Visual hierarchy | Stable elements |
| --- | --- | --- |
| Workspace welcome | Editorial page heading, main action cards, Recent chats, then Chasers you’ve used when available | Outer frame and Pages rail retain the approved layout. |
| History | Group headings, folder hierarchy and thread rows with quiet metadata | Search occupies the same heading row. Folder guides and trailing utility slots keep their positions when states change. |
| Chat | Pinned title, transcript, composer and optional History surface | Distinguish the physical side of a user bubble from the language direction within the bubble. Date and time metadata stay subordinate to messages. |
| Connected Systems | Page heading, Create Chaser disclosure, then saved Chasers | Keep labels, fields, section edges, error area and submit slot aligned through disclosure changes and asynchronous discovery. |
| Dialog or sheet | Clear title, content, decision row | Keep the frame steady while its internal detail changes. Use a visible busy or error state within the existing layout. |

Start with the task the person is trying to complete. A primary action needs readable contrast, deliberate proportions and a predictable place. A utility needs an effective hit area and a recognizable mark. A row needs to retain the room used by its metadata even when that metadata yields to an action.

A warm panel on a warm canvas is easier to read when you separate it by lightness and controlled edge contrast. Reserve stronger borders for focus, an input boundary or an important sectional division. Avoid stacking a filled chip, heavy border and shadow around the same small control. Use a neutral container for variable content such as an imported logo.

## Work with tokens, system text and content

1. Find the nearest equivalent screen and inspect its layout, tone and same-state examples. Reuse foundation text colors, interface type and action tokens before adding a local role.
2. Plan rest, hover, press, focus, selected, unavailable, busy and error states as a set. Test text and controls over the actual composited background, including gradient extremes and hover. Preserve readability when the accent color changes between themes.
3. Check the startup palette and both appearance modes if changing a background or transfer between screens. Avoid a frame of white before the resolved dark palette.
4. Use distinct grouping and label hierarchy to express importance. Keep copy short and concrete. An empty surface can explain the next real action. An unavailable agent needs a reason. Add labels for controls where a glyph alone is ambiguous.
5. Use locale formatting for dates, calendar boundaries, times and counts. Show a status only when the corresponding operation is in that state.

```css
/* Layout belongs to the feature. Its palette comes from semantic roles. */
.connectionMeta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-inline-size: 0;
  padding-inline-start: 12px;
  color: var(--text-secondary);
}

.connectionMeta bdi {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.connectionCount {
  margin-inline-start: auto;
  font-variant-numeric: tabular-nums;
}

.connectionArrow:dir(rtl) { transform: scaleX(-1); }
```

For Hebrew layout, start with `inline-size`, `padding-inline` and `inset-inline-start`. Mirror symbols whose meaning is directional, such as a chevron for opening the next view. Leave the stroke and orientation of a plus, close mark, check, logo or warning untouched. When movement has a direction, check the actual expected destination rather than negating every transform. Test a Hebrew label containing Latin email, a long URL and numeric metadata, and check that each piece is read in its own logical order.

## Review before accepting a design

- Compare the same view and state in light and dark. Include pointer rest, hover, press, keyboard focus, reduced motion and forced colors.
- Use narrow and wide layouts. Include approximately 320px or 390px for the touch layout plus a wide desktop with classic scrollbars. Check actual horizontal overflow, the active scroll owner, independent rails and whether any action moves under the pointer.
- Compare related app surfaces as a set. Use the frozen comparison fixture to distinguish intentional changes from shared regressions. Keep scene integrity checks and thresholds and change only the expectation supported by a clarified design decision.
- Prefer a localized, realistic fixture over redesigning for placeholder copy. Inspect empty, loading, permission failure and populated states before declaring a layout done.
