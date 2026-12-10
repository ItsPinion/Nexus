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

Phase 11 browser E2E, password recovery and screenshots are verified (8/8 tests: four Chromium and four Firefox). The live-provider scope decision is closed for this release: deterministic mock integrations only; no OAuth or live publishing. Provider-neutral token-vault/OAuth-state primitives remain documented for future use and do not block this release.

## Provider-neutral security groundwork (implemented)

- AES-256-GCM token encryption/decryption helper with random 96-bit IVs, authenticated tags, and a versioned payload.
- Strict 32-byte encryption key validation.
- OAuth state SHA-256 digest and constant-time digest verification helper; raw state should not be persisted.
- Unit coverage for encryption round-trip, IV uniqueness, tamper rejection, malformed key/payload and OAuth state verification.

### Limitations / next steps

These helpers are not yet wired to database persistence, environment configuration, OAuth routes, or a provider adapter. The caller must provide and securely manage the 32-byte key. This is intentionally groundwork rather than a functioning OAuth integration.

## Phase 11 browser verification update — 10 December 2026

The browser E2E workstream is verified: 8/8 Playwright tests passed across Chromium and Firefox against a fresh isolated PostgreSQL database. Coverage includes authentication/session restoration, profile persistence, logout, forgot-password and reset-password screens, direct/group chat, persisted messages, realtime read receipts, planner CRUD, mock social-account connection and analytics refresh. Sanitized Chromium screenshots are archived under docs/evidence/screenshots/. See docs/evidence/phase-11-e2e-results.log.

The browser suite does not exercise live social APIs, OAuth callbacks, external token exchange or real publishing.

## Security-groundwork integration — bounded for this release

The encryption and OAuth-state helpers remain tested primitives, not a completed integration. That integration is explicitly out of scope for this mock-only release. No provider token is stored, so deployment key configuration, encrypted token persistence and one-time OAuth state are not required for Phase 11 closure. Retain the audit as the security checklist for future provider onboarding.

## Live-provider scope decision — closed for this release

**Decision (10 December 2026):** Retain deterministic mock social accounts, metrics and publishing. Live social provider APIs, OAuth, token refresh and live publishing are excluded from this release. No provider is selected or authorized, and no live capabilities are claimed. This is a release-scope decision, not a technical blocker. Provider-specific onboarding can be reconsidered in a future phase with approved platform choice, developer-app access, scopes and authorized test accounts.

## Security audit result

The four token-vault/OAuth-state unit tests are now included in the standard API test script. The isolated Phase 10 rerun passed 39 API/database/provider/security tests across 22 gates, including the password-reset lifecycle test. The security-integration audit records the remaining production integration requirements for live providers: managed key configuration and rotation, AAD context binding, encrypted persistence, expiring one-time OAuth state, PKCE/redirect policy and token lifecycle. See docs/phase-11/security-integration-audit.md.

## Password recovery — implemented and verified

- `POST /api/v1/auth/forgot-password` returns the same success payload for known and unknown email addresses.
- Reset tokens are generated from cryptographically secure random bytes; only SHA-256 token hashes are persisted.
- Tokens expire after 30 minutes, are single-use, and are replaced when a new request is issued for the account.
- IP and normalized-email rate limits reduce automated abuse.
- Successful reset updates the Argon2id password hash and revokes all active sessions.
- Production delivery uses Resend (`RESEND_API_KEY`, `MAIL_FROM`). Local development logs the reset link if mail credentials are absent.
- API integration tests verify enumeration safety, token hashing, single-use redemption, old-session revocation and login with the new password; Playwright covers both recovery screens in Chromium and Firefox.
- Production email delivery is a deployment configuration prerequisite. Configure a Resend API key and verified sender domain before enabling recovery in production; live email delivery is not claimed as tested.
- Password recovery is independent of OAuth and live social-provider integration.
