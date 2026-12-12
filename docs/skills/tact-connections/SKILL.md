---
name: tact-connections
description: Change Ace Chaser registration, credentials and tool policies or connect production services behind the existing Workspace and Agent Core contracts.
---

# Replace integrations without changing the interaction

The UI makes real requests. The local issuer simulates organizational sign-in, the development gateway routes configured systems and the bookstore and Office Directory exercise local tools. Interactive Core and the deterministic browser-test engine serve different purposes. Saving an external definition does not prove that credentials work or that an agent was provisioned. Orchestration remains a preview.

## Preserve registration semantics

Keep one inline create and edit form. Preserve the verified creator as permanent admin. Keep stable connection IDs, images, authentication, grants and policy on edit. Keep legacy tab-local records scoped to their original owner and lifetime.

Use the Workspace client in `web/src/services/workspace/connections.ts`. Check before saving. Cancel stale checks and discard late results when the endpoint changes. Reset endpoint-specific policies on that change. Retain choices on rediscovery of the same system.

| Check result | Editor response |
| --- | --- |
| `gateway_registration_required` | Explain the missing organizational registration, block creation and offer recheck. |
| `credentials_required` | Present the requested personal header fields and one verification action. Keep verification separate from personal credential storage. |
| `ready` | Reveal tools in place. Allow submission when the rest of the form is valid. |

New tools start enabled. Missing approval metadata defaults to review. A reported dangerous tool always requires approval. Preserve the prior approval preference when disabling a tool. Evidence eligibility still requires runtime source verification.

```js
const updatedPolicy = {
  ...policy,
  timeout: timeoutSeconds,
  max_calls_per_run: callsPerRun,
};
```

Validate these numeric settings on both client and server. Keep timeout in seconds and the call limit per run.

## Connect a real deployment

1. Configure public sign-in settings through `VITE_OIDC_ISSUER`, `VITE_OIDC_CLIENT_ID`, `VITE_OIDC_SCOPE` and `VITE_OIDC_RESOURCE`. Register the actual callbacks and verify PKCE, issuer and audience. Keep secrets server-side.
2. Supply `VITE_WORKSPACE_URL`, `VITE_CORE_URL`, `VITE_AGENT_ORIGINS` and `VITE_EVIDENCE_ORIGINS` to the frontend build. Restrict destinations to approved origins. Validate the authorized catalog, public authentication metadata, availability, management permissions and revision conflicts.
3. Replace the local registry and gateway adapter behind Workspace. For organizational SSO, verify gateway registration and exchange a token intended for the trusted tier for a downstream audience-specific token. Confirm actual AD FS and LiteLLM support. For personal headers, keep only field definitions in the shared record. Store values write-only in a managed credential service scoped to user and connection. Invalidate them when the endpoint or required header contract changes.
4. Connect the actual Core runtime and provisioning path. Use the stable connection ID as the model for registered MCP chats. Keep stream parsing in the service client. Confirm event shapes, approvals, stop, steering, reconnect, pagination and structured final responses against the deployed contract. Expose chat only when the server advertises availability.

Run the same contract checks against isolated adapters. Cover an unregistered system, expired credentials, a second user, a stale discovery response, policy round-trip and one authorized read-only tool call. Report which paths were simulated and which reached a real integration.

## Understand local capabilities before changing the contract

| Boundary | Current local capability | Validation needed outside local fixtures |
| --- | --- | --- |
| Identity | Development issuer and signed token validation | Real sign-in, token expiry and renewal, audiences, verified group mapping and access scope |
| Workspace | Authorized catalog, preferences, persisted connection definitions and scoped credential use | Storage migration, ownership, concurrency, revocation and directory integration |
| Gateway and MCP | Only configured local Bookstore and Office Directory discovery sources. Local Bookstore uses delegation and supports reservation writes. Office Directory exposes read-only tools. | Real registry and gateway mapping, approved destinations, per-method credential flow and operational readiness |
| Core | Interactive Bookstore development runtime and a separate scripted browser engine. The connected mock chat recognizes Office Directory requests and calls `list_offices`. | Real SDK and agent compatibility, run and event parity, shared recovery routing and enforced effective tool policy |
| Deployment | Create Chaser saves a definition | Versioned provisioning, cluster rollout, readiness, rollback and removal remain production integration work |

The local Bookstore engine ignores the policy timeout and call limits. A local Office approval setting prevents the connected chat path from proceeding instead of starting a review. Use the production contract to decide whether settings may be exposed as enforced. A green unit test for defaults is evidence about preference parsing. Enforcement needs a test of a denied or constrained runtime call.

## Keep endpoint authority on the server

An editor can accept approved HTTPS syntax and loopback HTTP for development. It must never independently interpret a string as authority to call a remote system. Parse and validate in Workspace, then match the approved source and intended authentication flow. Reject unsupported destinations and treat discovery status as advisory until server-side execution rechecks access. A configured external personal-auth definition may save even if the local adapter cannot execute a tool for it.

Use generation or abort handling tied to endpoint and authentication input. Render the results for the newest submitted input. A network response for an older form state must never re-enable submission or overwrite the policies of a different endpoint.

```text
Input A → start check A
Input B → cancel check A, start check B, clear A-specific policies
Check A resolves anyway → discard
Check B yields ready → display only B's tools
Save B → validate ownership, destination and submitted revision in Workspace
```

Separate the following data paths.

- The shared definition may carry the chosen authentication mode and the names, labels, instructions and formats of personal headers. Credential values stay out of shared responses, app logs and browser storage.
- A transient discovery check may use caller-provided credentials. Persistent credential updates go through the scoped credential endpoint. Bind stored values to the caller and connection. Changing a destination or its required header contract invalidates the old credential binding.
- Personal access, creator ownership, delegated management and grant editing are different permissions. Keep the creator permanent. Delegated managers may edit or delete where authorized. Grant changes stay with the verified creator. Group membership comes from verified claims.
- Organizational sign-in authorizes the browser request. On-behalf-of exchange happens at the trusted service tier using an explicit downstream audience. Keep any gateway or Core secret out of public build variables and return values.
- Recheck access at execution. One successful discovery response does not grant indefinite access or prove subsequent tool availability.

## Exercise real staging behavior safely

Bring up identity and the approved service origins first. Fetch the authorized catalog with a dedicated staging identity, add one read-only connection, compare discovery schema and metadata, then open a new chat. Compare the stream and run snapshots to the current Core wire contract. A catalog completion route can change where the first send goes while recovery still uses the shared Core base origin. Test reload, live-event continuation, edit, queue, stop and paging before calling a multi-Core route compatible.

Run the same sequence as a second user with no grant, then after granting, then after removing access. Exercise a stale revision, expired personal credential, denied delegation, unexpected evidence target and late discovery response. Keep identities and credentials in the proper staging environment. Report results separately for simulated sources, read-only staging calls and intentionally untested writes.

Use `docs/release/integration.md` for environment variable names, adapter boundaries and staging rollout steps. Keep a local fixture for every error or state the browser handles so it can be verified without a real tenant.
