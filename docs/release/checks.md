# Verification boundaries

| Question | Evidence |
| --- | --- |
| Does the approved interface survive the conversion? | Side-by-side renders in the same browser compare desktop and mobile, English and Hebrew, light and dark, and populated chat, rail, overflow menus, confirmations, approvals and queues. The original preview is the reference. |
| Can someone use the real sign-in and conversation path? | Browser journeys exercise S256 PKCE, the catalog, streamed updates, validated answers, real source pages and multiple sessions. Separate Firefox and WebKit smoke journeys reach the final inventory evidence link. |
| Can an interrupted operation execute more than once? | Core and bookstore integration tests cover command identity, stale revisions and duplicate writes. Browser journeys cover edit/approve/reject, reconnection, steering and queued work. Deployment against the real tool service requires its own durable idempotency contract. |
| Can people recover their place and draft? | Keyboard, touch and pointer tests cover marker selection, focus after Escape, jump to latest, draft expansion, manual title scrolling, editing and IME composition events. Device-native IME and assistive technology acceptance should also be performed with organizational users. |
| Do accessibility accommodations preserve controls? | Checks cover forced colors, reduced motion, focus return, a 320-pixel-wide landscape viewport and unavailable web fonts. Screenshot sampling measures text against the actual gradient backgrounds. |
| Are secrets and private history contained? | Tests exercise expiry, wrong audiences, scopes, two principals, refresh rotation and trusted source destinations. The browser uses in-memory tokens. Release review includes the npm and Python advisory registries. |
| What is outside the local release evidence? | Real AD FS claims and delegation, real Agent Core events and the downstream APIs must be verified in organizational staging. Production capacity, database restore and operational response depend on the deployed infrastructure. |

Screenshots and machine-readable results are generated under `.artifacts/`. See the [release commands](README.md) to repeat the checks.
