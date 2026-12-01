# Organizational sign-in

The local issuer represents a workstation already signed in as Charlie. It binds no passwords or social accounts. Its automatic assertion of the mock identity is a development fixture. Keep the development stack on loopback.

The web client uses OIDC discovery, Authorization Code + S256 PKCE, state and nonce, and verifies the ID token's JWKS signature, issuer, audience and expiry. Redirect transaction state lives in tab-scoped session storage. Tokens stay in memory; reloads re-enter the issuer's HTTP-only SSO session and return to the same route. The client refreshes shortly before access-token expiry. An explicit API 401 triggers one token renewal and one replay of the same request. Concurrent callers share renewal. A second 401 triggers fresh organizational sign-in and restores the current route; a repeated failure after reauthentication is surfaced instead of entering a redirect loop. A transport failure never automatically replays a write. The sign-out endpoint validates a session-bound ID token hint, clears the provider cookie and revokes outstanding grants for that session. Previously issued access tokens expire in ten minutes.

## Registration

| Application | Client ID | Registered callback | Access-token audience | API permission |
| --- | --- | --- | --- | --- |
| Workspace | tact-web | http://localhost:5173/auth/callback | tact-platform | workspace |
| Bookstore | bookstore-web | http://localhost:5174/auth/callback | bookstore | bookstore |

Both public clients may request `openid profile`. Request `offline_access` for rotating refresh tokens. The service rejects reused authorization codes, binds each code to its registered client, callback and verifier, and invalidates a refresh family if a spent refresh token is replayed.

The MCP gateway exchanges the original workspace bearer at the issuer's token endpoint using the confidential client `tact-gateway`, JWT bearer grant, `requested_token_use=on_behalf_of`, and `resource=bookstore`. Downstream APIs verify the system audience and permission. Development signing material and randomized gateway credentials are atomically created in the stack's private data directory.

## External issuer configuration

Configure `VITE_OIDC_ISSUER`, `VITE_OIDC_CLIENT_ID`, `VITE_OIDC_SCOPE` and `VITE_OIDC_RESOURCE` for the web build. On resource servers configure `TACT_ISSUER` to the token's exact issuer and `TACT_JWKS_URI` to the published signing-keys endpoint. Mock settings include `TACT_WEB_ORIGIN`, `TACT_BOOKSTORE_ORIGIN`, `TACT_MOCK_UPN`, `TACT_MOCK_NAME`, `TACT_DATA_DIR` and `TACT_GATEWAY_SECRET`. The configurable display name and UPN refer to one simulated workstation identity.

For a real deployment register HTTPS redirect and post-logout URLs, validate discovery and expected issuer, map scopes, stable subject and UPN claims, provision the confidential gateway registration from a secret manager, and verify PKCE, refresh, cross-device sign-in and delegated exchange against the organization's AD FS instance. A successful run against the mock certifies the local contract only.

Credential-carrying service endpoints and public redirect origins require HTTPS outside loopback development. The workspace validates the discovered issuer, signing keys and protocol endpoints before using them. The API accepts an access token for its single configured resource with the required scope and stable subject. Returning to a workspace page through the browser history cache starts a fresh organizational session check.
