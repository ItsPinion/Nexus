# Phase 12 — Security and authorization review

**Review date:** 10 December 2026
**Status:** Engineering review completed for the current mock-only release scope. This is not a penetration test, independent audit or security certification.

## Scope reviewed

- Authentication, password hashing, access/refresh token lifecycle and session revocation.
- Password-reset token generation, persistence, expiry, single-use behavior and enumeration resistance.
- API route authentication, user/resource ownership checks, state-changing request Origin checks and validation/error handling.
- Social-account ownership boundaries, chat membership authorization, content ownership and publishing-job authorization.
- Production dependency advisory status and repository secret-handling conventions.
- Browser-level authorization boundaries and responsive behavior.

## Findings and verification

| Area                            | Result                                                                                                                                                                 | Evidence / boundary                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Password storage                | Argon2id; plaintext password is not persisted or returned                                                                                                              | `apps/api/src/auth/crypto.ts`; API tests                        |
| Access/refresh sessions         | Opaque tokens; SHA-256 hashes persisted; access expiry, refresh rotation and family revocation on replay                                                               | `apps/api/src/auth/service.ts`; auth integration tests          |
| Password reset                  | Random 32-byte token; SHA-256 hash at rest; 30-minute expiry; single-use redemption; all active sessions revoked on success                                            | `apps/api/src/auth/service.ts`; password-reset integration test |
| Account enumeration             | Forgot-password endpoint returns the same success payload for registered and unknown addresses                                                                         | `apps/api/src/auth.test.ts`                                     |
| Abuse controls                  | Login, registration, forgot-password and reset endpoints have in-memory rate limits; forgot-password also throttles normalized email                                   | `apps/api/src/auth/routes.ts`                                   |
| Route authorization             | Protected APIs require a valid bearer identity; resource lookups are scoped to the authenticated owner or active conversation membership                               | API integration tests; Playwright security journey              |
| Origin/CORS                     | Exact configured web origin is enforced on cookie-backed and state-changing routes; CORS allows the configured origin with credentials                                 | API integration tests; Playwright security journey              |
| Input/error handling            | Strict Zod validation on sensitive request bodies; generic unexpected errors do not echo exception text or submitted secrets                                           | `apps/api/src/http.test.ts`; route schemas                      |
| Dependency audit                | Initial audit found two high and one moderate advisory; patched Drizzle ORM, `ws` and `@hono/node-server`; final `pnpm audit --prod` reports no known vulnerabilities  | `package.json`, workspace manifests and lockfile                |
| Browser authorization           | User B cannot list, fetch metrics for or disconnect User A's connected mock account; untrusted Origin mutation is rejected; anonymous account route redirects to login | `e2e/security.spec.ts`                                          |
| Keyboard accessibility baseline | Login controls expose labels, follow a predictable tab sequence and show visible focus indicators in Chromium and Firefox                                              | `e2e/security.spec.ts`                                          |
| Automated accessibility         | Axe scans eight routes across WCAG 2.1 A/AA and best-practice tags; no serious/critical violations in Chromium or Firefox                                              | `e2e/accessibility.spec.ts`; Phase 12 E2E log                   |
| Secret scanning                 | Gitleaks scanned working tree and all 24 available Git commits; no leaks found; CI workflow added                                                                      | `.gitleaks.toml`; `.github/workflows/secret-scan.yml`           |
| Secret handling                 | Local `.env` files are ignored; tracked examples contain placeholders only; no production secrets are required in source                                               | `.gitignore`, `apps/api/.env.example`, repository scan          |

## Load/reliability smoke test

The isolated Phase 12 runner applied committed migrations to a fresh disposable PostgreSQL database, started the API and executed 400 HTTP requests at concurrency 10: 200 liveness requests and 200 database-backed readiness requests. The final run recorded zero failed requests. The observed p95 was 17.1 ms for `/health` and 26.3 ms for `/health/ready`; the configured smoke threshold is 1,000 ms per endpoint. This is a local regression/load smoke test, not a production capacity benchmark or a guarantee of throughput under sustained user traffic.

## Residual risks and explicit limitations

1. Authentication and forgot-password rate limits are process-local. A multi-replica deployment requires a shared rate-limit store and distributed abuse controls.
2. Presence and typing state are process-local; horizontally scaled Socket.IO deployment requires a shared adapter/state strategy.
3. Production HTTPS/WSS, HSTS, CSP, database/backup encryption at rest, backup restore, key management and production email sender configuration must be verified in Phase 13.
4. Resend email delivery requires `RESEND_API_KEY` and a verified `MAIL_FROM`; production delivery was not tested because deployment credentials/domain are not configured.
5. Live social OAuth/token persistence and publishing are excluded from the mock-only release. The existing token-vault/OAuth-state helpers are isolated primitives, not an active provider integration.
6. Gitleaks found no leaks in the working tree or the 24 available commits. A GitHub Actions workflow is configured to repeat the scan on push/PR; the hosted workflow result is pending the next push.
7. Socket.IO reconnect coverage is a deterministic 30-cycle reconnect exercise plus a 30-second single-process connection soak; it does not represent long-duration internet/network behavior or multi-node deployment.
8. Axe scans cover eight routes and report no serious/critical issues; manual screen-reader and assistive-technology evaluation remains outstanding.
9. No formal penetration test, independent security audit, production-scale load test or disaster-recovery exercise is claimed.

## Conclusion

No known production dependency advisories remain after the dependency updates. The reviewed authentication, ownership, validation and origin controls are covered by automated tests, and the new browser suite verifies cross-user social-account isolation. The current implementation is suitable for continued integration hardening within the documented mock-only scope; production deployment controls and multi-instance scaling remain separate release gates.

## Additional Phase 12 verification

- Playwright keyboard checks confirm the login form exposes accessible labels, follows a predictable Tab sequence and displays visible focus indicators in both Chromium and Firefox. Axe scans now cover eight routes in both browsers with no serious/critical violations; this does not replace manual screen-reader testing.
- The publishing worker recovery test simulates a worker crash by leaving a persisted job in a stale `processing` lease, then invokes the worker recovery path and verifies that the job is requeued, claimed and completed exactly once. The test is `apps/api/src/publishing/worker-recovery.test.ts` and is included in the standard API test command.
- The updated aggregate API/database suite passes 40/40 tests. The extended browser suite passes 18/18 tests (nine per browser). The chat integration test performs 30 reconnect cycles and a 30-second authenticated connection soak.
