# Ace logo assets

The provisional app logo is the [suits-only full-cut pair](variants/suits-only/full-cut/). The logo-only home link is physically leftmost in both English and Hebrew. The visible mark is about 51px wide on desktop and 44px on compact screens, with equal top and left insets. The image is black in light mode and white in dark mode. Its accessible label is Ace or אס. The browser favicon uses the same pair and follows the browser’s color-scheme preference.

The eight transparent 1254 × 1254 PNGs live in four pairs under `variants/`. Choose `suits-only` or `with-dashes`, then `full-cut` or `inset-cut`. Full cut separates the right stroke. Inset cut ends inside both edges. The [original PNGs](originals/) are the two supplied white-background source images.

To switch designs, update both logo imports in [Toolbar.jsx](../../shell/layout/navigation/toolbar/Toolbar.jsx) and both favicon `href` values in [index.html](../../../index.html). To revise the active artwork in place, replace both PNGs in `variants/suits-only/full-cut/`. Keep the black and white versions aligned on the same transparent canvas. If the artwork’s transparent margins change, adjust the logo offsets in [toolbar.css](../../ui/theme/shell/toolbar.css). Check both app themes, both favicon URLs, and the toolbar in English and Hebrew after replacing the artwork.
