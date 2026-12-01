# Phase 7 — Social provider boundary and integration notes

## Adapter boundary

The current mock adapter is the initial implementation of the provider-neutral boundary. Its public contract exposes demo identities, normalized metric snapshots and explicit capability flags.

## OAuth flow intended for a live provider (not implemented)

1. Authenticated user selects a provider.
2. Server generates cryptographically random OAuth state, binds it to the user/session and expiry, and stores it server-side.
3. Server redirects to the provider's authorization endpoint with the exact configured redirect URI and minimal requested scopes.
4. Callback validates and consumes state once, rejects mismatched/expired state, and exchanges the authorization code server-side.
5. Server validates provider identity and persists account metadata plus encrypted token material using a vetted key-management scheme.
6. Refresh and revoke operations occur server-side; token values never enter logs, API response bodies or frontend storage.

Future-flow diagram (not delivered functionality):

    User -> Nexus: Connect
    Nexus -> Nexus: Create one-time state
    Nexus -> Provider: Authorization redirect
    Provider -> Nexus: Code + state callback
    Nexus -> Nexus: Validate and consume state
    Nexus -> Provider: Server-side code exchange
    Provider -> Nexus: Token + identity
    Nexus -> Nexus: Secure token storage and account metadata
    Nexus -> User: Connected account

## Token storage and redaction rules

- No tokens are stored in the Phase 7 mock implementation.
- Do not place tokens in client-side storage, logs, test artifacts or screenshots.
- Live token material must be encrypted at rest with key separation and rotation procedures before real providers are enabled.
- API responses expose account metadata/scopes only.
- Access to connected-account records is scoped to the authenticated account owner.
- Disconnect should eventually revoke provider authorization and erase token material; mock disconnect only marks the account disconnected.

## Mock fixture

Three deterministic demo identities are available: Studio Aurora, Aurora Studio and Aurora Updates. Each fixture provides normalized sample counts/rates with stable timestamped values. This is test data, not real platform telemetry.

## Capability matrix

| Capability | Mock | Live providers (future) |
|---|---|---|
| Identity | Fixture | Provider-specific OAuth identity |
| Metrics | Deterministic fixture values | API dependent |
| Pagination | Not needed for fixtures | Adapter-specific normalization |
| Publishing | Disabled | Scope and platform dependent |
| Refresh | Disabled | Provider-specific lifecycle |
| OAuth | Not implemented | State/callback design above |
| Rate limits | Not simulated | Normalized errors and retry metadata needed |

## Error and normalization expectations for future adapters

Normalize authentication errors, expired authorization, permission/scope errors, rate limits, transient provider failures, pagination, UTC timestamps and metric units. Never silently convert unsupported capabilities into successful no-op behavior.

## Live provider selection

No live platform was selected or verified in this phase. Provider developer-console access, app review, scopes, account type requirements and rate limits remain Phase 11 gating items.

