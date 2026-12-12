# Workspace service

The workspace service supplies the signed-in user's agent catalog and preferences. Ace presents single-system specialists from that catalog as Chasers. Agent Core owns conversations and runs together, so a queued message, new run, approval, or deletion can be committed in one transaction. Core mounts the conversation management router from this package.

From the repository root, install the locked Python dependencies and run the service with the local issuer available.

```sh
tools/tact setup
services/.venv/bin/python -m uvicorn services.workspace.app:app --host 127.0.0.1 --port 8101
```

The default catalog includes Bookstore, Mail, and Analytics. Each registration has a canonical name, localized names and descriptions, a set of capabilities, a route, and the scopes required for visibility. An absent route represents an unavailable integration. Relative routes resolve against the configured public Core origin. Set absolute HTTPS URLs for other services. Configuration is loaded at startup.

| Environment variable | Purpose |
| --- | --- |
| `TACT_AGENT_CATALOG` | Path to a JSON file following `catalog/agents.json`. |
| `TACT_CORE_PUBLIC_URL` | Public origin for relative agent routes. Defaults to `http://localhost:8000`. |
| `TACT_WEB_ORIGIN` | Allowed browser origin. Defaults to `http://localhost:5173`. |
| `TACT_WORKSPACE_DATABASE_URL` | SQLAlchemy PostgreSQL or SQLite URL. Local default is `workspace.sqlite3` under `TACT_DATA_DIR`. |
| `TACT_DATA_DIR` | Local data directory. Defaults to `.data`. |
| `TACT_ISSUER`, `TACT_JWKS_URI` | Organizational token issuer and its signing-key endpoint. |

Preferences support PostgreSQL via psycopg and SQLite in the local development environment. The database role needs DDL privileges while the startup migration runs. Migrations acquire a transaction-scoped lock, reject unknown schema versions, and preserve user preferences across restarts.

## HTTP interfaces

Protected workspace routes require the organizational access token with the workspace scope. Preferences and conversations are scoped to the validated subject. A changed display name preserves ownership.

| Method | Resource | Result |
| --- | --- | --- |
| GET | `/health` | Startup has completed. |
| GET | `/v1/agents` | Permitted registrations under `agents`. |
| GET | `/v1/preferences` | Language, appearance, and revision. |
| PATCH | `/v1/preferences` | Submit the observed revision and at least one changed field. A concurrent update returns 409. |
| PATCH, on Core | `/v1/threads/{id}` | Submit the observed metadata revision and a title, archive state, bookmark change, or folder assignment. Set `folder_id` to null to unfile a conversation. Returns the updated metadata. |
| DELETE, on Core | `/v1/threads/{id}?revision=N` | Removes the owned thread and associated data. A content-free deletion marker prevents a delayed submission from recreating the thread. |
| GET, on Core | `/v1/folders` | List the signed-in account's folders. The conditional thread summary index also includes this collection in the same snapshot as chat membership. |
| POST, on Core | `/v1/folders` | Create a folder with a name and optional parent_id. Sibling names are unique after Unicode normalization and case folding. |
| PATCH, on Core | `/v1/folders/{id}` | Submit the observed revision and a name or parent_id. A null parent moves the folder to the root. Moving into a descendant returns 409. |
| DELETE, on Core | `/v1/folders/{id}?revision=N` | Dissolve the folder and move its immediate children and chats, including archived chats, to its parent. A sibling-name conflict rolls the transaction back. |

Archiving and deletion are unavailable during a live run, approval, or unreconciled approved write. A metadata conflict requires reloading the current state.

## MCP connections

The browser uses the same Workspace routes for registration and per-user access. All routes require the Workspace bearer. Agent Core receives the stable connection ID as the chat model and uses the existing chat and streaming contracts.

| Method | Resource | Result |
| --- | --- | --- |
| GET | `/v1/mcp-connections` | Discover permitted connections, public auth requirements, and a chat endpoint when available. |
| POST | `/v1/mcp-connections/check` | Check an endpoint and auth definition. Organizational SSO confirms gateway registration and discovers tools. Personal auth returns `credentials_required` until optional check credentials are supplied. Check credentials are used for that verification only. |
| PUT, DELETE | `/v1/mcp-connections/{id}` | Save or remove a definition. An organizational connection without a gateway registration is rejected. |
| GET | `/v1/mcp-connections/{id}/access` | Check `ready` or `credentials_required` for the current user. |
| PUT, DELETE | `/v1/mcp-connections/{id}/credentials` | Verify and save, or clear, the caller's credentials. Values are write-only. |

The local Office Directory exercises both auth methods at `http://127.0.0.1:5180/mcp`. For personal headers, try `Authorization` with format **Bearer** and the synthetic value `office-personal-demo`. A creator's check leaves the first-use prompt in place. The local runtime returns actual results from the read-only office listing tool. The SSO path exchanges the Workspace access token at the mock AD FS token endpoint, and the protected MCP validates the separately issued Office audience.

The local adapter routes only to configured mock destinations. Personal values are encrypted at rest and scoped to the verified subject and connection, with a 24-hour development lifetime. Changing the endpoint or required header names or formats invalidates saved values. For a platform deployment, supply a managed `TACT_MCP_CREDENTIAL_KEY` or use the organization's credential service behind the same interface. The integration still needs an adapter for the production registry, LiteLLM and AD FS version and audience checks, and the real Agent Core tool runtime.

## Tests

```sh
services/.venv/bin/python -m pytest -c services/pyproject.toml services/workspace/tests
```

Set `TACT_TEST_POSTGRES_URL` to a **dedicated test database** to include the concurrent PostgreSQL migration and update test. The remaining integration tests use per-test SQLite databases and exercise real identity and Core ASGI endpoints, including separate principals, token audiences and ownership boundaries.
