# Bookstore source application

Start the repository's local stack to run the bookstore at `http://localhost:5174`, its FastMCP Streamable HTTP endpoint at `http://localhost:8103/mcp`, and the MCP gateway at `http://localhost:8102`. The stack also starts the organizational identity mock used by these services. Each service can run independently with Uvicorn using `services.bookstore.app:app`, `services.bookstore.mcp.app:app`, or `services.gateway.app:app`.

## Records and evidence

The catalog at `/` leads to `/books/{book_id}` and each available branch's `/inventory/{branch_id}/{book_id}`. A successful reservation gets its own `/reservations/{reservation_id}` receipt visible to the reserving principal. Opening an evidence URL follows the source application's own code/PKCE sign-in flow and returns to the original record. The source pages read through the bookstore HTTP API with their bookstore-audience access token.

The initial catalog includes Piranesi, Invisible Cities and The Left Hand of Darkness. The Central branch starts with four copies of Piranesi. SQLite stores inventory and reservations under `TACT_DATA_DIR`. A single transaction checks the available quantity, decrements stock and inserts the receipt. The authenticated subject and approval request ID identify one write across process restarts and retries. Reusing an approval ID with different arguments returns a conflict.

## Tool registration

Only bookstore API routes carrying the `x-bookstore-tool` OpenAPI extension are exported. FastMCP builds its tools from that specification and calls the real HTTP API. Tool discovery publishes `timeout`, `max_calls_per_run`, `evidence`, and `dangerous` in each tool's `_meta`. The mock exposes catalog, stock, reservation and record-specific evidence tools. Agent Core handles approval and run-level limits. The API revalidates every request and retains ownership of its data.

Core calls `POST /tools/{name}` on the gateway with the original platform bearer, a separate trusted-service credential in `X-Tact-Service`, and the argument object. The gateway exchanges the platform token for a bookstore-audience token using the identity service's OBO grant. It sends only that delegated bearer to MCP. MCP validates it and forwards it to the bookstore API. Evidence URLs contain record identifiers only.

## Configuration

| Variable | Purpose |
| --- | --- |
| TACT_DATA_DIR | Private directory for durable inventory and generated development credentials. Set by the local stack. |
| TACT_BOOKSTORE_ORIGIN | Browser-facing origin used for evidence links and the registered source callback. |
| TACT_BOOKSTORE_API_URL | Internal origin for source-page and MCP calls to the bookstore API. |
| TACT_BOOKSTORE_MCP_URL | Gateway's full MCP endpoint URL. |
| TACT_ISSUER | Trusted organizational issuer shared with the other services. |
| TACT_AUTHORIZE_ENDPOINT, TACT_TOKEN_ENDPOINT | Optional trusted endpoint overrides for the local mock routes. |
| TACT_CORE_GATEWAY_KEY | Core-to-gateway credential. A private per-installation value is generated locally when omitted. |
| TACT_GATEWAY_SECRET | Confidential gateway client's credential used only for OBO. |

The bookstore is a single-process local source mock with bounded in-memory browser sessions. Restarting it triggers a fresh source SSO redirect; reservations and inventory persist.

## Verification

Run `services/.venv/bin/python -m pytest -c services/pyproject.toml services/bookstore/tests services/gateway/tests` from the project root. The tests exercise FastMCP discovery and HTTP conversion, evidence generation, request arguments, browser redirect binding, owned-record access, token forwarding, gateway errors, and atomic retries of concurrent writes.
