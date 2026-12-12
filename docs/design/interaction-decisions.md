# Interaction decisions — December 11, 2026

## Direction

Preserve the approved resting layout, typography and palette. Motion should explain location, progress, a state change or a confirmed action. The latest user correction supersedes mechanically adding every demonstrated effect: language, appearance, composer utilities and other small icons stay fixed under the pointer. Do not put marketing effects on consequential approvals. Keep token-based colors, dictionary-owned language and reduced-motion support.

Apply this standard on every surface, including navigation, search and History, forms, settings, dialogs, chat controls, and new integration flows. Keep the response immediate and let any motion track a real state change. Reduced motion applies CSS state changes immediately across the app, including the final layout and opacity of disclosures.

## Original references: 23 demonstrated ideas

The thirteen examples in the first reel and ten demonstrated principles in the second are accounted for below. The second contains nine numbered tips plus an unnumbered frequency-of-use comparison; its advertised numbered tenth tip is withheld behind a DM request. Do not claim that withheld content was reviewed.

| Idea | Application or contextual decision |
| --- | --- |
| Button press | Small enabled-action press feedback. Utility icon positions stay fixed. Disabled controls and reduced motion do not transform. |
| Moving selection indicator | Pages uses one measured current-page surface, retargeted on navigation and resized for compact layout and Hebrew. |
| Number counter | Queue and approval counts settle over 180ms; exact accessible numbers update immediately, with tabular digits. |
| Expanding cards | Folder branches and response activity reveal in place. Keep an existing disclosure rather than inventing cards. |
| Magnetic buttons | Deliberately removed following the user's correction: pointer-chasing utility icons were distracting. Stable hit areas and clear hover feedback fulfill the interaction need. |
| Pointer spotlight | A faint 4% local highlight only on the primary workspace choice cards. No pointer spotlight on saved-chat rows or utility controls. |
| Icon morph | Compact navigation uses a short opacity crossfade between open and close icons. No blur, wobble or icon translation. |
| Expanding button labels | Retain existing contextual tooltips and responsive page labels; do not expand frequent toolbar controls and shift neighbors. Keyboard focus remains equivalent. |
| Directional steps | The Chaser directory uses forward/back direction with logical RTL inversion. |
| Animated sorting | Saved chat/recent rows move between measured positions; do not animate unchanged rows. |
| Drag and drop | Queue keeps pointer tracking, neighbor displacement, edge scrolling, keyboard reorder and server acknowledgement on release. |
| Interruptible motion | CSS current-page transitions and disclosure changes retarget; measured row animations cancel obsolete motion. |
| Animated undo | Archive acknowledgement offers Undo; restoring the same chat uses measured row movement. Never fabricate an acknowledged restore. |
| Success pulse | Approval and folder feedback shows pending first; a restrained check confirms only a successful response. |
| Expand same element | Inline folder forms, disclosures and chooser transitions preserve context. Existing destructive confirmation remains explicit. |
| Crossfade icon | Compact menu crossfade is sufficient. Decorative scale/blur removed. |
| Rubber-band edge | Retain native boundary behavior. No synthetic bounce on transcript, queue or history: it would conflict with precise dragging and reader position. |
| Reveal masks | Preserve title edge fades and scroll boundaries without hiding controls. |
| Focus staging | Existing dialogs stage background focus, restore their opener and show keyboard focus. Unresolved remains the existing response-level movable inspector. |
| Frequency of use | Frequent controls respond immediately; transient surfaces have short transitions. No recurring celebration or send windup. |
| Fitts's law | Coarse-pointer actions have 44px hit areas, including history/folder options, queue tools and review controls. |
| Hick's law | Keep primary actions distinct, contextual options in existing menus and exclusive approve/edit/reject during approval. |
| Immediate feedback | Guard duplicate actions, show pending without false success, keep retryable inputs on failure and acknowledge only after the server. |

## Other accessible videos

The detailed observed examples and timestamps are in [the profile reference notes](references/instagram-motion.md) and [the four additional reels](references/additional-ux.md). Those documents record observed guidance and applicability; they are not claims that every illustrated feature exists in this application.

Useful shared principles are applied through the current design system: theme-aware elevated surfaces, concentric corners, softer layered shadows, limited accent colors, tabular counts, trigger-relative popovers, stable primary controls, visible form labels, actionable validation, deliberate destructive actions and preserved scroll on Back. Archive and empty-library recovery now give a direct next action. Initial loading has a quiet text-first skeleton, with no perpetual shimmer.

Do not introduce password rules into SSO, shopping-cart flight into chat actions, particle celebrations into tool approvals, a hold-to-confirm replacement for accessible review, multi-selection stacks without multi-select behavior, or swipe archive that conflicts with queue gestures. These are contextual omissions, reinforced by the user's latest instruction to prefer restraint over adding animation for its own sake. A theme-wide circular reveal was evaluated and omitted; keep the calm acknowledged preference change.

## Access boundary

The public profile exposed four reels and one carousel. Show more required sign-in. All four visible reels plus the separately supplied second reference and four additional supplied reels were inspected through their actual demonstrations. Further account history and gated comments were not reviewed. No exhaustive account-wide review is claimed.

## Verification

Maintain concrete run results in WORKSPACE-BRIEF.md. Browser regressions cover stationary utility glyphs, reduced motion, forced colors, restrained primary-card feedback, current-page retargeting, approval acknowledgement, queue tracking and transcript disclosure continuity in English/Hebrew. Unit checks cover count retargeting, contracts, transport recovery, dictionaries and shared palette ownership.

## Frequent controls and chat entry

Keep wide rows anchored on press. Use tonal hover and pressed states, a small arrow movement only on hover-capable devices, and a short eased arrival for a chat opened from Recent. The age and More share one slot. The outgoing element clears immediately and the incoming one fades in over 68 ms without waiting on a second transition. When a menu is closing, hold the dots until the menu exits. Keep all position changes off under reduced motion. [IBM Carbon motion](https://www.carbondesignsystem.com/building-blocks/foundations/motion/overview), [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/motion), [W3C guidance on animation from interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
