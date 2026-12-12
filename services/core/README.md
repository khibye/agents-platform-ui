# Agent Core development service

The interactive bookstore Deep Agent exercises the web application's real transport and identity boundaries. Run it from the repository root with the project's documented stack command. Its ASGI entry point is `services.core.app:app`. The service uses the workspace catalog's scope policy and verifies the same organizational access token received by the UI. That token travels unchanged to the MCP gateway alongside a separate service credential. No user tokens are stored in conversation history.

## Connect Z.ai

Place the following line in `services/core/.env` from the repository root. The file is ignored by Git and read by Core when a run starts. After adding a key, select Continue on a run that asked for one.

```dotenv
ZAI_API_KEY=your-key-here
```

The default model is `glm-4.7` on the general Z.ai API. Set `ZAI_MODEL` or `ZAI_BASE_URL` in the same file if your account uses a different supported model or endpoint. Environment variables take precedence. The model receives conversation context and tool results to answer the user. The organizational access token stays on the trusted service path. [Z.ai API overview](https://docs.z.ai/guides/overview/overview)

## Streaming interface

`GET /v1/models` lists Bookstore. `POST /v1/chat/completions` accepts a streaming text completion with `model` set to `bookstore` or a chat-capable Workspace connection UUID, `stream: true` and a final user message. The UI also sends stable `thread_id`, per-submission `request_id` and `locale`. Plain clients that omit these extension fields get a fresh conversation and request ID. Repeating a previously accepted command with the same owner, ID and payload is safe. Reusing a request ID for a different command returns 409.

For a registered connection, Core checks access through the trusted Workspace origin before accepting a turn. Missing personal credentials return HTTP 428 without creating chat state. The local connected-agent fixture supports listing offices through the registered MCP using the same streaming and history interfaces as Bookstore. Workspace handles delegation and per-user credentials. Configure the trusted Workspace origin with `TACT_WORKSPACE_INTERNAL_URL` (default `http://localhost:8101`).

The response is an SSE stream of OpenAI-style `chat.completion.chunk` objects, followed by `data: [DONE]`. The independent worker continues when a reader disconnects. Every event has a durable SSE ID and an extension:

```json
{"x_tact":{"version":1,"type":"delta","thread_id":"…","run_id":"…","cursor":24,"payload":{"text":"Central "}}}
```

| Type | Payload | Meaning |
| --- | --- | --- |
| started | empty object | A new or resumed operation has started. |
| tool_decision | tool, outcome | A confirmed approval or rejection, emitted per proposed action when the review resumes execution. The run and saved message expose receipts ordered by their raw progress offsets. |
| progress | text | A publishable description of current work, also in delta.reasoning_content. |
| delta | text | Incremental answer text, also in delta.content. |
| interrupt | id, revision, action_requests, review_configs | The checkpoint requires human approval. Review the actions in the order requested by the graph. The response includes the allowed decisions for each action. |
| final | sections, unresolved | The validated authoritative answer. The final chunk has finish_reason set to stop. |
| stopped | reason if applicable | The operation reached a safe checkpoint. |
| failed | message | Operational failure. This is distinct from unresolved work requiring another system. |
| steered | text | A new instruction was applied to the current run. |

New final events include `x_tact.sent_at`, the Unix millisecond timestamp of the committed assistant message. Snapshot and message-window rows expose the same optional `sent_at` field for user and assistant messages. The user row is available on acknowledgement. Pre-migration messages without an exact recorded time leave the field null.

After obtaining a thread snapshot, subscribe to `GET /v1/threads/{id}/events?run_id={run}&after={cursor}`. Only events following the cursor are delivered. After a terminal segment or interrupt, re-read the snapshot. An interrupt closes that SSE segment while retaining the run. Subscribe again after the decision to see further progress and the eventual final. A newly started FIFO run has its own run ID. Use a fresh bearer token when resuming after expiry.

## Commands and recovery

- `GET /v1/threads` returns snapshots, while `?view=summary` provides a lightweight owner-scoped index supporting `If-None-Match` and 304. Changes to a thread's metadata, queue, messages or run lifecycle advance its revision. Answer deltas have their own SSE cursor. `GET /v1/threads/{id}` returns current control state, the latest 40 messages, `message_page` boundaries and a compact user-message index for navigation.
- `GET /v1/threads/{id}/messages` returns `{thread_id, messages, page, revision}`. Use one of `before`, `after` (opaque signed cursors), or `around` (message ID), with `limit` from 1 to 100, default 40. Cursors are bound to the owner and thread. Removed anchors require refresh (409); invalid cursors return 422. Page metadata includes total, generation, boundaries and availability in both directions. Edits advance generation so clients discard superseded chunks; ordinary appends retain existing chunks. UI pagination does not truncate the agent's model context.
- `POST /v1/threads/{id}/control` accepts `request_id`, `run_id` and `action` (stop, continue, steer or resume). Steer includes text or a queue item ID. Resume additionally requires the current interrupt ID, revision, and an ordered decisions array. An edit contains the action's complete updated arguments and creates a new revision for explicit approval. A stale decision returns 409.
- `POST /v1/threads/{id}/queue` accepts `request_id`, `revision` and an add, remove, move, edit, save, cancel, pause or resume operation. Pause durably suspends automatic delivery for this thread. The current run can finish, and explicit steering remains available. Resume starts the next eligible item when the current run has completed. Snapshots and summaries expose the boolean `queue_paused`. Position and editing state are durable. Starting an edit holds the item in the queue until it is saved or released. Queue mutations return a snapshot.
- `POST /v1/threads/{id}/messages/{message_id}/edit` accepts `request_id`, `text`, `locale`, `expected_revision`, `run_id` and `expected_run_version`. Snapshots expose a server-owned `can_edit` flag for user messages. Edits reject dangerous executions at or after the selected message and unresolved writes. An eligible edit supersedes the visible suffix, fences older workers, starts a fresh run from retained context, and advances the queue revision. Existing queued follow-ups are retained and paused until resumed. An empty queue keeps its current delivery setting. Audit events and write receipts are retained.
- `PATCH` and `DELETE /v1/threads/{id}` use optimistic metadata revisions. These routes share a database transaction boundary with runs through the workspace metadata router.
- ASGI startup converts unfinished processing to a stopped checkpoint. Continue schedules it with fresh authorization. A downstream reservation is keyed to the individual approved operation. A lost response can be reconciled through that same key. After an external write begins, Stop waits for its receipt and evidence before confirming. The worker never persists a token to restart a write on its own.

Run snapshots and summaries include a control `version`. Versioned SSE records carry the matching `x_tact.run_version`. A client sends `expected_run_version` with control commands and `expected_queue_revision` when steering a queued message. If another tab has changed the reviewed state, HTTP 409 directs the client to refresh. Approval also requires the interrupt ID and revision. Replaying the original request ID returns the current snapshot without repeating its effect. Clients that omit the new version fields can continue using the earlier contract.

## Development configuration

Run **one worker per Core SQLite database**. Configure its path with `TACT_CORE_DB` (default `.data/core.sqlite3`, or under `TACT_DATA_DIR`). `TACT_GATEWAY_URL` defaults to `http://localhost:8102`; `TACT_WEB_ORIGIN` defaults to `http://localhost:5173`. The scripted fixture cadence is adjustable using `TACT_STEP_SECONDS` and `TACT_CHUNK_SECONDS`.

Edit the bookstore instructions in [the system prompt](deep/graph/prompt.txt). The SQLite checkpointer uses the Core database.

The default interactive engine discovers the bookstore MCP tools and their metadata. The model chooses its own tools and writes the sections and unresolved items. A dangerous call interrupts the graph for review, and the decision resumes that graph. Citation verification checks provenance against results from evidence tools. Tool policy fields for timeouts and call counts are ignored by this mock.

The automated visual and interaction suite explicitly selects `TACT_CORE_ENGINE=fixture` for repeatable bookstore responses without model credentials.

Run the isolated service tests with `services/.venv/bin/python -m pytest -c services/pyproject.toml services/core/tests`.
