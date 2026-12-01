# Phase 11 — Live integration readiness audit

## Verified current baseline

- No live social provider is selected, approved, or verified.
- The existing social provider is a deterministic mock fixture only.
- No live OAuth credentials, token persistence, OAuth callback, token refresh, provider API calls, or live publishing are implemented.
- Phase 10 publishing execution intentionally uses a mock publisher.
- Candidate providers previously mentioned in project scope are not treated as selected integrations.

## Provider onboarding checklist (per provider)

- [ ] Choose platform and supported account types.
- [ ] Confirm platform API documentation, API version, scopes and restrictions.
- [ ] Confirm developer app registration and test account access.
- [ ] Configure exact redirect URI and secrets outside repository.
- [ ] Confirm OAuth grant and PKCE/state requirements.
- [ ] Verify profile/identity endpoint and response schema.
- [ ] Verify metric endpoints, pagination, quotas and data freshness.
- [ ] Verify supported publish formats, media requirements and idempotency limits.
- [ ] Confirm token encryption/key management, rotation, revocation and deletion.
- [ ] Integration tests using authorized account and redacted evidence.

## Security gate

No OAuth or publishing flow should be enabled until provider-specific requirements and credentials are supplied and the implementation includes one-time state validation, redirect URI allowlisting, server-side code exchange, secure token encryption at rest, scope minimization, revocation handling and secret redaction.

## Phase 11 status

The provider-neutral preflight and documentation are prepared. Live integrations remain blocked by provider selection, app registration, authorized test account and approved credentials/scopes. No live operations are claimed or simulated as real.

## Provider-neutral security groundwork (implemented)

- AES-256-GCM token encryption/decryption helper with random 96-bit IVs, authenticated tags, and a versioned payload.
- Strict 32-byte encryption key validation.
- OAuth state SHA-256 digest and constant-time digest verification helper; raw state should not be persisted.
- Unit coverage for encryption round-trip, IV uniqueness, tamper rejection, malformed key/payload and OAuth state verification.

### Limitations / next steps

These helpers are not yet wired to database persistence, environment configuration, OAuth routes, or a provider adapter. The caller must provide and securely manage the 32-byte key. This is intentionally groundwork rather than a functioning OAuth integration.
