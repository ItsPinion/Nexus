# Phase 11 — Security integration audit

**Audit date:** 10 December 2026
**Status:** Audit complete; production integration remains gated on provider selection and deployment key management.

## Current implementation

The provider-neutral security module is located at apps/api/src/social/security/token-vault.ts.

- AES-256-GCM encryption/decryption is implemented with a random 96-bit IV and 128-bit authentication tag.
- The encrypted payload is versioned (format version 1).
- The helper rejects keys that are not exactly 32 bytes.
- OAuth state can be SHA-256 hashed and checked with constant-time digest comparison.
- Four tests cover round-trip encryption, IV uniqueness, tamper rejection, malformed keys/payload versions, and OAuth-state verification.
- The social-account table stores account metadata and declared scopes only. It has no access-token or refresh-token columns.
- No OAuth callback, authorization-code exchange, PKCE flow, token refresh, provider SDK, or live provider API is present.

## Integration gap found and corrected

The four security tests were stored in the nested social/security directory, but the API workspace test command only included root-level and social-root test globs. As a result, the standard API test suite did not execute them.

The API test script now includes the nested security test path. The Phase 10 isolated integration harness was rerun on 10 December 2026:

- 22 verification gates passed, 0 failed.
- 39 API/database/provider/security tests passed, 0 failed, including the password-reset integration test.
- Fresh PostgreSQL migrations, type checks, production builds, live API readiness, mock publishing retries/idempotency and clean shutdown passed.
- The four token-vault/OAuth-state tests are now included in the standard API test run.

## Remaining security integration work

These are not implemented and must not be implied by the helper tests:

1. **Key configuration:** Add deployment-managed key configuration, strict encoding/length validation, startup failure when a live provider requires encryption but no key is configured, and a key identifier/version strategy for rotation.
2. **Ciphertext context binding:** Bind encrypted credentials to the owning user, social account and provider using authenticated additional data (AAD), so ciphertext cannot be moved between records without detection.
3. **Persistence boundary:** Add encrypted token persistence only after a provider and token lifecycle are selected. Never store raw access/refresh tokens or place credentials in generic metadata/logs.
4. **OAuth state lifecycle:** Persist only a state digest, with user/provider/redirect context, expiry, one-time consumption and replay rejection. Add PKCE and exact redirect-URI allowlisting where required by the chosen provider.
5. **Lifecycle handling:** Implement token refresh, revocation, disconnect cleanup, credential deletion, key rotation and safe failure behavior.
6. **Operational controls:** Keep secrets out of logs and error responses; document backup/restore handling for encryption keys and test recovery with a controlled test key.

## Why token persistence is not being added now

The current adopted implementation boundary is mock-provider only. The project decision log explicitly says mock accounts store metadata and scopes, not provider secrets or tokens, until a real provider is selected. Adding a dormant encrypted-token column or a simulated OAuth state table now would create a speculative credential lifecycle without a provider's actual token formats, scopes, expiry rules, revocation semantics or PKCE requirements.

The correct next integration step depends on the live-provider decision. A provider-neutral design can be prepared, but persistence and OAuth lifecycle code should be implemented against the selected provider's documented requirements and an authorized test account.

## Release recommendation

Defer live social integrations for the current release. Keep the deterministic mock adapter, keep the security primitives and tests, and revisit only when the product owner selects a provider and supplies developer-app approval, authorized test-account access, exact scopes, redirect URI requirements and credential/key-management arrangements. This recommendation is pending explicit product-owner confirmation.
