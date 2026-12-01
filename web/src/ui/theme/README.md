# Workspace theme

The approved HTML preview is the visual reference. The workspace imports `styles.js` once. Its order establishes the palette, shared typography and controls, feature styles, and appearance-specific selector bindings. The startup screen imports its own palette because it renders before the authenticated application loads.

## Choose a token by its role

- Use the foundation roles for text, surfaces, focus, typography, and motion. A component-specific treatment such as the evidence underline or approval shadow belongs to its feature palette.
- Each palette keeps its default and dark values together in separate files. Put the entire shadow or gradient in a token when the effect changes with appearance.
- Use component styles for layout, interactive states, breakpoints, and reduced motion. Keep DOM-measured quantities such as title travel and composer height local to their owners. Define masks that depend on those quantities on the element so they resolve in its scope.
- The conversation rail, history list, and text editor scroll independently. Use logical properties for bidirectional layout and preserve the explicitly physical alignment of user messages and evidence.

The theme unit checks run with the client suite. The browser suite compares the production application with the approved preview in English and Hebrew, both appearances, and desktop and mobile layouts.
