# Resume work on Ace

Use the existing checkout. Start with [AGENTS.md](../../AGENTS.md), the [workspace brief](../../WORKSPACE-BRIEF.md) and the [project skills index](../skills/README.md). The brief holds user decisions and dated test results. The latest user instruction takes priority. Preserve local work, saved conversations and ignored configuration. Check current processes and available tools directly.

## Start in a fresh session

Run from the repository root.

```sh
git status --short --branch
git log -1 --oneline
git diff --stat
git diff --cached --stat
curl -fsS -o /dev/null -w '%{http_code}\n' http://localhost:5173/
```

A 200 response proves the web host answered. Inspect the running app before assuming it matches source. Check [all eight ports](../../tools/local/ports.py) before launching a second stack. If dependencies are missing, follow the [setup guide](../release/README.md). With the stack down, use `./tools/tact build` then `./tools/tact start` to serve the compiled app, or `./tools/tact dev` for hot reload. A normal build replaces `web/dist` and can change the running preview. For an isolated build use `TACT_WEB_BUILD_DIR="$(mktemp -d)" ./tools/tact build`. Python service changes need a restart. Check for active runs first.

Use live data only for read-only inspection. Never print credentials, tokens or environment files. Keep writes, tool approvals, destructive flows and new test chats in disposable environments.

## Where to continue

Use **Ace** / **אס** for the app and **Chaser** / **צ׳ייסר** for a single specialist. Preserve the technical vocabulary and identifiers documented in the integration guide when changing public copy.

The provisional logo uses the suits-only full-cut artwork. The [brand asset guide](../../web/src/assets/brand/README.md) lists all eight PNGs and the toolbar and favicon files to update when replacing the logo.

| Area | Code and current behavior |
| --- | --- |
| Home and navigation | [Routes](../../web/src/shell/routing/destinations.js), [Workspace](../../web/src/workspace/home/) and [used-agent tray](../../web/src/workspace/home/used-agents/). Cards search by Chaser name and open filtered History at the latest active chat or an archived target. Preferences owns sign-out. Orchestration is a localized coming-soon screen. |
| Conversations | [UI](../../web/src/conversation/), [client](../../web/src/services/chat/) and [Core wire contract](../../services/core/README.md). Preserve response evidence, approval revisions, queue order, edit eligibility, cursor recovery, cross-tab consistency and server-owned history. |
| Connected Systems | [Editor and state](../../web/src/workspace/screens/collections/agents/), [network contract](../../web/src/services/workspace/connections.ts) and [Workspace storage](../../services/workspace/connections/). Authenticated definitions persist. Older tab-local previews remain separate. |
| Real integrations | [Replacement and staging guide](../release/integration.md). Interactive Bookstore can call Z.ai. Isolated browser tests use the scripted engine. Office chat exercises a single read tool. Registration does not provision production infrastructure. |
| Design | [Interaction decisions](../design/interaction-decisions.md), [ideas awaiting selection](../design/motion-opportunities.md) and [rich response options under exploration](../design/generative-responses.md). Preserve shared tokens, English and Hebrew dictionaries, stationary hit targets, visible keyboard focus and reduced motion. |

## Verify a change

- Run `npm --prefix web run test:client` and `./tools/tact test:services` for client and backend checks. The PostgreSQL case requires a dedicated disposable test database. Record any skip.
- Run `./tools/tact verify:e2e --port-offset 12000 -- recent-agents/cards.spec.ts agent-filter/filter.spec.ts` for the Workspace cards and filters. Omit the spec arguments for the full suite. Choose a free offset across all services. The [runner](../../tests/run-e2e.py) builds with separate ports, temporary storage and [fixture settings](../../tests/run_support/environment.py). Output goes to `.artifacts/e2e/<offset>/`.
- Run `TACT_E2E_PORT_OFFSET=12000 ./tools/tact verify:coverage` separately. It clears previous raw coverage. A focused run cannot establish current full-suite coverage. Keep [release boundaries](../release/checks.md) in mind, especially physical devices and organizational infrastructure.
- Check `./tools/tact check:structure` and `git diff --check`. Update the brief with the exact scope, failures, reruns and deployment state. Keep at most three maintained files in each directory.

Earlier folder, arrival and palette tasks are recorded in the brief. Old session timings, temporary screenshot paths and previous sandbox errors are historical. Reproduce a failure on the current checkout before treating it as outstanding.

## Cleanup history

The [approved fixture](../../web/tests/browser/fixtures/approved-preview/) is a frozen visual reference. Preserve its checksums, evidence link and comparison thresholds. Continue editing the real app under `web/src/`. The removal inventory below records the earlier cleanup for reference.

- The prototype cleanup deleted 47 tracked files: all 27 sources under `src/`, 14 PNG captures, the two copies of the halls photo, `package.json`, `package-lock.json`, and `preview.js`. The four fixture files moved to the browser test directory. The obsolete install, `.DS_Store`, and empty project directories were removed.
- The retired comparison included `MessageActionsLab.jsx`, `OptionPreview.jsx`, their stylesheet, both `messageDesign` dictionaries, and the two lab-only specs `journeys/presentation/accessibility.spec.ts` and `message-design.spec.ts`. Its old URL is exercised by the Workspace destinations test.
- Removed obsolete stylesheet branches for `dangerItem`, `composeIcon`, `archiveLink`, `homeConversations`, `hubgrid`, `recentChat`, `nextLabel`, `historyLink`, `titleEdit`, `proposedArguments`, `actionArguments`, `areas`, `meta`, `find`, `source`, and `reject`. Removed the three unused tokens `--archive-link-ink`, `--home-conversations-surface`, and `--home-conversations-ink`, plus the old archive-link contrast case.
- Removed the unused `Answer` alias and public exports of `ReaderAnchor`, `reset`, `OrganizationIdentity`, `PageQuery`, `isAttending`, and `countDuration`. The i18n barrel no longer re-exports `directionOf`, `formatsFor`, or `Locale`. Their active direct imports remain in use.
- Removed these ten keys from each locale: `chat:history.browse`, `chat:history.archivedTitle`, `chat:approval.viewDetails`, `common:navigation.main`, `folders:unfiled`, `folders:dragChat`, `workspace:destinations.Agents`, `workspace:status.noNotifications`, and `workspace:screens.Preferences.rows.{language,appearance}.value`.
