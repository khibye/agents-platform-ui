# Instagram interaction references

## Inventory status

The publicly visible profile grid showed four reels and one carousel. Its “Show more” action opened a sign-in prompt, so this is the accessible boundary, not a count of everything published on the profile. The four visible reels are the first supplied reel and the following three, whose downloaded videos were inspected:

- [December 11 reel](https://www.instagram.com/shiv.remastered/reel/Dgz3A-WSu2P/)
- [December 9 reel](https://www.instagram.com/shiv.remastered/reel/DguRfwDSKPc/)
- [December 6 reel](https://www.instagram.com/shiv.remastered/reel/DgnCFaVy5Zi/)

The second supplied reel below is a separate reference and was not counted in that profile grid.

## First supplied reel

[Part 1: dashboard microinteractions](https://www.instagram.com/reel/DgsEoveSQFd/) names thirteen examples in the video: button press, tab indicator, number counter, expanding cards, magnetic buttons, mouse spotlight, icon morphing, expanding buttons, slide direction, animated sorting, drag and drop, interruptible animations, and animated undo. The examples demonstrate changes in response to an action, maintaining spatial continuity and keeping transitions responsive to a new action. The video explicitly labels magnetic button movement as desktop-only with a 10 px maximum offset, and shows keyboard focus as a trigger for expanding buttons.

## Second supplied reel

[Ten design tips](https://www.instagram.com/reel/DgOXXIOtR2O/) ends with a visible list naming pulse to confirm, expand the same element, crossfade icons with blur, rubber band past the edge, reveal with masks, stage the focus, Fitts law, Hicks Law, and Doherty threshold. The tenth entry is blank in that list; it is not identified here. The displayed Doherty example contrasts waiting on the server with immediate feedback and suggests responding in under 400 ms. Immediate feedback should not be presented as confirmation that an unconfirmed server action succeeded.

## Eleven more microinteractions

The [December 11 reel](https://www.instagram.com/shiv.remastered/reel/Dgz3A-WSu2P/) compares identical interfaces with and without motion. Approximate source timestamps:

- **0:09–0:13:** Theme switching spreads the new theme outward from the clicked toggle.
- **0:14–0:18:** A progress line fills toward the next step over 220 ms, accompanying the updated step indicator.
- **0:20–0:25:** Skeleton content resolves inside the same card bounds to avoid layout shift.
- **0:27–0:31:** Password requirements and strength update while typing, before submission.
- **0:33–0:37:** A list resists movement beyond its boundary and springs back on release.
- **0:38–0:42:** An inbox row reveals an Archive action progressively during a swipe, then snaps to its resting position.
- **0:43–0:47:** A destructive button fills during a 1.2-second hold; releasing early cancels. This is a reference example, not a replacement for accessible confirmation or server authorization.
- **0:49–0:52:** A formatting toolbar appears next to selected text.
- **0:54–0:57:** Completing a task triggers decorative particles that fade within 360 ms.
- **0:58–1:02:** Dragging three selected files gathers their thumbnails into one counted stack.
- **1:03–1:09:** Completing the final task collapses its row over 200 ms, then the empty state rises over 220 ms.

The durations and gestures are examples in the video, not blanket implementation requirements. Preserve equivalent keyboard and non-drag paths, reduced-motion behavior, and truthful pending and confirmed states when applying any pattern.

## Design-system consistency

The [December 9 reel](https://www.instagram.com/shiv.remastered/reel/DguRfwDSKPc/) promotes the Astryx component system. Around 0:15–0:20 it contrasts inconsistent spacing, grays and buttons with shared design rules; around 0:25–0:35 it presents a component library and setup command. This is a product promotion, not independent verification of its claims or an instruction to install it. The transferable idea is to use the application's existing shared components and tokens consistently.

## Five visual rules

The [December 6 reel](https://www.instagram.com/shiv.remastered/reel/DgnCFaVy5Zi/) compares a colorful dashboard with a more restrained version. At approximately 0:13–0:19 it illustrates concentric nested corner radii; 0:20–0:30 replaces arbitrary gaps with a four-point spacing rhythm; 0:31–0:40 layers ambient and contact shadows and a highlight for depth; 0:41–0:50 uses progressively lighter dark surfaces for elevation; and 0:51–1:02 uses a 60:30:10 dominant, secondary and accent color example. These are heuristics for the illustrated design, not requirements to replace the approved product palette or force exact numeric ratios.
