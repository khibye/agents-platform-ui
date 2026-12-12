# Running and releasing Tact

From the project root, use Node 22.18 or newer, npm, uv and Python 3.12–3.14. The lockfiles live beside their respective applications.

```sh
tools/tact setup
tools/tact build
tools/tact start
```

Add `ZAI_API_KEY=your-key-here` to `services/core/.env` to enable the Deep Agent. The Core reads that file at run time.

Open [the workspace](http://localhost:5173/). The local launcher binds services to loopback. Its mock issuer signs in the example organizational user. Ask Bookstore “Is Piranesi available at Central?” and open its stock record. Try “Reserve one copy of Piranesi at West” to inspect the approval workflow. These actions use local demo inventory and chat storage under `.data/`. Ctrl-C stops the supervised stack. Use `tools/tact dev` for frontend hot reload.

## Release checks

```sh
tools/tact check:structure
tools/tact test
npm --prefix web exec -- playwright install chromium
tools/tact verify:e2e
tools/tact verify:coverage
npm --prefix web audit --omit=dev
```

The end-to-end runner builds a production bundle on a separate set of loopback ports with a fresh database. Its checks include SSO, cross-session changes, approval and rejection, stream reconnect, stock evidence, localized layout and pixel comparisons against the approved preview. The coverage command instruments a separate build. Browser reports live under `.artifacts/`. The structure check covers maintained code, test fixtures and documentation, excluding dependencies, generated output and caches. The workspace PostgreSQL integration test runs when `TACT_TEST_POSTGRES_URL` points to a dedicated test database. See [verification boundaries](checks.md) for test scope.

## Deployment boundary

Use the [integration guide](integration.md) to trace the browser calls, identify local mocks, and plan staging with organizational identity, gateway, tool services and Agent Core.

Deploy the static client from `web/dist/` after configuring the public service URLs at build time. Set `VITE_CORE_URL`, `VITE_WORKSPACE_URL`, `VITE_AGENT_ORIGINS` and `VITE_EVIDENCE_ORIGINS` for the relevant destinations. Use comma-separated origin lists for agent and evidence destinations. Configure `VITE_OIDC_ISSUER`, `VITE_OIDC_CLIENT_ID`, `VITE_OIDC_RESOURCE` and `VITE_OIDC_SCOPE` with the organization's identity team. Values prefixed VITE are public. Register the exact callback and sign-out URLs. Serve the release through HTTPS with the matching explicit connect origins in `TACT_BROWSER_CONNECT_ORIGINS`. The bundled host serves only the application entry routes and fingerprinted assets. Publish new assets before replacing the HTML entry, and retain previous hashed assets for established tabs.

Corporate rollout needs acceptance against the real issuer, signing keys, scopes, redirect registration, enterprise browser policies and downstream OBO exchange. The local sign-in service and bookstore Deep Agent are development fixtures. The real Core requires the stream, interrupt, versioning, idempotency and recovery contract documented in [the Core guide](../../services/core/README.md). Configure, retain and back up organizational chat data according to the operator's policies. Exercise restore, key rotation and failover in that environment. The local mock Core uses one SQLite worker. The [workspace guide](../../services/workspace/docs/README.md) describes the PostgreSQL option and ownership boundaries.

## Design decisions checked against external guidance

- A route composes capabilities. An adapter owns a changeable external contract such as streaming or authentication. Grouping by the decision that can change keeps individual files small while preserving useful module boundaries. [Parnas on decomposition](https://doi.org/10.1145/361598.361623) · [React component hierarchy](https://react.dev/learn/thinking-in-react)
- Dictionary namespaces follow product responsibilities. Direction belongs to the interface or individual text run. The physical side of user messages and source links is a separate layout decision. [i18next namespaces](https://www.i18next.com/principles/namespaces) · [W3C bidirectional text examples](https://www.w3.org/International/articles/inline-bidi-markup/bidi_examples.html)
- Semantic color roles let application components share dark and light palettes. Browser screenshots catch fallback fonts and optical differences that a computed style inspection can miss. [IBM Carbon color tokens](https://carbondesignsystem.com/elements/color/tokens/)
- Explicit run transitions provide announcements for assistive technology. Keep streamed answer fragments out of live announcements. Keep keyboard focus visible and allow reduced motion. [W3C status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
- Concurrent updates and browser lifecycle restoration can make view state stale. Reconcile with server state after reconnect. Validate session ownership before displaying protected history. Keep browser access and refresh tokens in memory. [React Working Group discussion](https://github.com/reactwg/react-18/discussions/21) · [Chrome team on back/forward cache](https://web.dev/articles/bfcache) · [OWASP browser storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)
- Test whether people can identify the current state, recover from an error, cancel an action, find existing controls and recognize what a destructive confirmation affects. Check focus transfer, reading order, viewport reflow, text spacing, input modality and hover dismissal in the rendered UI. [Jakob Nielsen’s usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) · [W3C accessibility quick reference](https://www.w3.org/WAI/WCAG22/quickref/) · [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
