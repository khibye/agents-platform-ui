---
name: tact-structure
description: Plan a Tact feature, place files, trace dependencies before cleanup, and verify changes without disturbing saved work.
---

# Structure and safe changes

Read the current brief and inspect the working diff before editing. Preserve unrelated uncommitted work. Identify the owner of each state transition, its consumers, the persistence boundary and the smallest observable regression test. Write the failing test first, implement the change, then simplify and rerun it.

## Group dependencies by behavior

Keep at most three directly maintained files in each directory, including tests and docs. Nest cohesive dependencies by task. Prefer named components, small functions and immutable updates. Keep feature state next to the behavior, network parsing in domain clients, shared interactions in UI and translated strings in paired dictionaries.

```text
web/src/
  workspace/screens/collections/agents/
    disclosure/
      AgentDisclosure.jsx
      AgentPager.jsx
      agent-pager.css
    policies/
      ToolPolicies.jsx
      ToolPolicy.jsx
      use-preview-tools.js
  services/workspace/
    connections.ts
  ui/
    controls/
    motion/
    theme/tokens/
  i18n/locales/common/
    en.json
    he.json
```

For a policy change, let the row describe the edit, the parent own the updated draft and the service validate the response. Keep verified identity, permissions and durable writes on the server. Workspace owns the authorized catalog, connections and preferences. Core owns conversations, runs, approvals and queues as one transactional domain.

## Remove only proven dead paths

Trace imports, lazy routes, generated selectors, class composition, translation keys in both languages, public entry points, scripts, fixtures and tests. Follow stored records from writer through migration, reader and recovery. A field absent from new writes can still restore an older chat. Preserve schema migrations, package markers, checkpoint and receipt readers and the deterministic browser engine while they serve those paths.

The app lives in `web/src`. Keep the frozen bundle in `web/tests/browser/fixtures/approved-preview` intact, including relative evidence files, checksums and comparison thresholds. Investigate a visual mismatch against the approved behavior before changing an expectation.

## Verify safely

Use read-only inspection with saved data. Exercise sends, approvals, edits, deletion, credential changes and migrations only with disposable fixtures. Keep private settings, secrets and local databases out of output. Use the isolated runner for browser tests. Pick an unused offset and separate concurrent offsets by more than 103.

```sh
npm --prefix web run test:client
./tools/tact test:services
./tools/tact check:structure
git diff --check
./tools/tact verify:e2e --port-offset 22100
```

For frontend coverage run `TACT_E2E_PORT_OFFSET=22300 ./tools/tact verify:coverage` separately. Instrumented runs share raw coverage storage. Aim for at least 80% measured coverage and check the changed behavior directly. Record actual passes, failures, skips and untested cases in the brief. Distinguish the build under test from any running preview.

## Start from the actual checkout

1. Read `AGENTS.md`, `WORKSPACE-BRIEF.md`, and `docs/continuity/SESSION-HANDOFF.md`. The brief holds dated decisions and measured results. An older pass can explain intent, but its test counts apply only to its own build.
2. Inspect `git status --short --branch`, `git diff --stat`, and `git diff --cached --stat`. Treat existing changes as work to preserve. Read the actual feature and test before making changes.
3. Check the active listeners and the trace of the running process before starting another stack. The default UI is on port 5173. The development supervisor also uses 5174, 5180, 8000, and 8100 through 8103. A successful web response establishes that its host is reachable. Verify the built asset or behavior before describing it as the current checkout.
4. If dependencies are missing, `./tools/tact setup` installs the locked Python and web packages. `./tools/tact dev` starts the stack with the browser development server. With the default stack idle and stopped, `./tools/tact build` followed by `./tools/tact start` serves the compiled app.
5. A default build replaces `web/dist`, which can affect the live preview. Stage a build in a separate directory to test it independently. A Python service change needs a coordinated restart. Check active work and preserve the data directory before restarting.

```sh
git status --short --branch
git diff --stat
git diff --cached --stat
TACT_WEB_BUILD_DIR="$(mktemp -d)" ./tools/tact build
./tools/tact verify:e2e --port-offset 22100 -- recent-agents/cards.spec.ts
```

## Route a change to its owner

| Behavior | Start here | Verify at the boundary |
| --- | --- | --- |
| Workspace cards, Recent, agent filter | `web/src/workspace/home` and `web/src/shell/routing` | Selected thread and filters agree with History after Back, Forward and direct entry. |
| Transcript, composer or chat action | `web/src/conversation` and `web/src/chat` | Local presentation remains consistent with the authoritative thread snapshot and stream. |
| Chat transport, cache or paging | `web/src/services/chat` | Decode malformed responses safely and deduplicate reconnect, paging and live updates. |
| Connections and tool discovery | `web/src/workspace/screens/collections/agents`, `web/src/services/workspace` and `services/workspace` | Preserve authenticated access and durable server-owned definitions. |
| Approval, queue, run or message mutations | `services/core` | Test persisted revisions, idempotency, ownership and recovery as well as visible success. |
| Reusable controls, themes or localization | `web/src/ui` and `web/src/i18n` | Verify every shared consumer that uses the changed state, role or token. |

Example for a new tool setting. Give the row a label and local input affordance. Store its draft at the editor boundary. Parse units and ranges in the client and enforce them on the write endpoint. Add a round-trip test through reload and an invalid-payload service test. This keeps one durable policy instead of a second source of truth in the display.

## Choose a verification environment

| Environment | Good for | Data rule |
| --- | --- | --- |
| Local build and unit tests | Imports, types, formatting, state reducers, parsing and pure transforms | Run in the existing checkout. Use a separate build directory when preserving an active preview. |
| `verify:e2e` | Authenticated journeys, real fixture sends, modal time and geometry, reload and cross-tab behavior | The runner provisions its own ports, browser build and disposable data with the deterministic engine. Run mutations here. |
| Served preview | Read-only checks of the deployed UI, theme and navigation | Keep actual saved chats, credentials and durable policies untouched. |
| Organizational staging | Real identity, service access, registered agents, stream and deployment contracts | Use a separate tenant and approved test fixtures. A local pass establishes only the behavior of the boundary exercised. |

Use a free offset for the full eight-port set and separate concurrent runs by more than 103. For isolated browser failures, first check listener collisions, environment variables and whether the fixture actually emits the intended state. Capture failed intermediary frames where flicker or scroll position matters. Measure coverage in its separate non-concurrent run. Inspect artifacts under `.artifacts/e2e/<offset>/`. Resolve regressions in behavior before changing expectations.

A useful handoff gives the selected behavior and source owner, exact commands and environment, passes and remaining skips, whether the preview was rebuilt, and how saved data was protected. List unresolved service integrations as staging work with a named boundary and a test that could prove readiness.
