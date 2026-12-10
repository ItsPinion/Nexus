# Phase 12 — Integration and quality test matrix

**Date:** 10 December 2026
**Status:** Complete for the defined local integration/quality gate. 18/18 browser tests, 40/40 API tests, 30 Socket.IO reconnect cycles plus a 30-second authenticated soak, axe scans, Gitleaks, dependency audit and the 400-request local load smoke are green.

## Browser E2E — 18/18 passed

The Playwright runner uses a fresh isolated PostgreSQL database and runs both Chromium-compatible Brave and Firefox. It restarts only the isolated API between spec files so the production in-memory registration/login limits remain enabled without one spec consuming another spec's test allowance.

| Spec                        | Coverage                                                                                                                      | Chromium | Firefox |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------: | ------: |
| `e2e/auth.spec.ts`          | Registration, login, profile persistence, session restore, logout, forgot-password and reset-password screens                 |     Pass |    Pass |
| `e2e/chat.spec.ts`          | Direct/group chat, message persistence, image URL message and realtime read receipts                                          |     Pass |    Pass |
| `e2e/planner.spec.ts`       | Draft CRUD, planned date, mock account connection, metrics and analytics refresh                                              |     Pass |    Pass |
| `e2e/security.spec.ts`      | Cross-user social-account isolation, metrics/disconnect authorization, untrusted Origin rejection, anonymous route protection |     Pass |    Pass |
| `e2e/security.spec.ts`      | Responsive overflow checks at 360, 390, 768, 1024 and 1440 CSS px across workspace, chat, planner, accounts and analytics     |     Pass |    Pass |
| `e2e/security.spec.ts`      | Login labels, keyboard tab order and visible focus indicators                                                                 |     Pass |    Pass |
| `e2e/accessibility.spec.ts` | Axe scans across eight routes (WCAG 2.1 A/AA and best-practice tags)                                                          |     Pass |    Pass |

Total: nine tests per browser, eighteen successful browser tests. The responsive test checks five viewports across five authenticated routes in both engines. Axe scans workspace, chat, planner, accounts, analytics, profile settings, login and password recovery; no serious or critical violations remain. Keyboard tests verify labels, tab order and visible focus.

## API/database and realtime integration

The chat integration test performs 30 authenticated disconnect/reconnect cycles using the same client, then maintains a live authenticated connection for 30 seconds with periodic conversation-membership acknowledgements. Reconnect and rejoin are verified after each cycle; the final session remains connected.

The Phase 10 isolated PostgreSQL runner remains the aggregate API integration harness. The latest run after dependency updates reported **22/22 verification gates and 40/40 API/database/provider/security tests passed**, including stale worker-lease recovery after simulated interruption. Coverage includes registration/auth/session rotation and replay, profile self-scope, password reset token hashing/expiry lifecycle, rate limits, database readiness failures, chat membership and message delivery/read receipts, provider fixture boundaries, content ownership, and publishing queue/retry/idempotency behavior.

## Load/reliability smoke

Command: `ARCHIVE_PHASE12_RESULTS=1 corepack pnpm test:phase12`.

- Fresh isolated PostgreSQL database; committed migrations and no schema drift.
- 10 concurrent workers; 200 requests to `/health` and 200 requests to `/health/ready`.
- `/health`: 200/200 successful; p50 5.6 ms, p95 17.1 ms, max 42.9 ms.
- `/health/ready`: 200/200 successful; p50 6.7 ms, p95 26.3 ms, max 54.9 ms.
- Threshold: zero failures and p95 no greater than 1,000 ms per endpoint.
- API graceful shutdown and disposal of only the temporary Compose database/volume/network passed.

This is a bounded local smoke workload, not a production capacity benchmark, sustained load test or SLA claim.

## Dependency and source review

- Initial `pnpm audit --prod` identified two high and one moderate advisory.
- Updated Drizzle ORM to 0.45.2 or later, `@hono/node-server` to 2.1.3 or later, and pinned transitive `ws` to 8.23.0 or later via pnpm override.
- Final `pnpm audit --prod`: **no known vulnerabilities found**.
- `git diff --check`, workspace typecheck, production build and Prettier checks passed after the updates.
- Gitleaks scanned the working tree (about 170.8 MB including installed dependencies) and all 24 available Git commits; no leaks were found. The `.gitleaks.toml` allowlist contains only the exact deterministic browser-test password and fake reset token.
- Added `.github/workflows/secret-scan.yml` to run Gitleaks on pushes, pull requests and manual dispatch. The hosted workflow has not run until changes are pushed.
- Tracked `.env` files are examples only; deployment secrets must remain in the hosting secret store.

## Accepted residual risks and release boundaries

- The Socket.IO test is a 30-cycle reconnect exercise plus a 30-second single-process soak, not a multi-hour or production-network soak.
- Axe scans cover eight representative routes and WCAG 2.1 A/AA plus best-practice rules; manual screen-reader testing and assistive-technology usability review remain human release checks.
- The load test is intentionally bounded and local; production-scale throughput, sustained concurrency, multi-node behavior and an SLA are not certified.
- Authentication rate limits and presence/typing are process-local. Multi-replica deployment requires shared infrastructure.
- No formal penetration test or independent security audit is claimed.
