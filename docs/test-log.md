# Test and Verification Log

Record the exact command, environment, scope, result, and date. A successful build is not evidence that a feature works end-to-end.

## Phase 0 — Full clean-checkout verification

**Date:** 30 November 2026
**Command:** `ARCHIVE_PHASE0_RESULTS=1 corepack pnpm test:phase0`
**Script:** [`scripts/test-phase-0.sh`](../scripts/test-phase-0.sh)
**Evidence:** [`phase-0-test-results.log`](evidence/phase-0-test-results.log)
**Verified commit:** `79fff6e5dadcb7f3672457d3477ba85bf1639b88`
**Result:** **20 passed, 0 failed.**

### Test environment

| Component               | Observed version / configuration |
| ----------------------- | -------------------------------- |
| Operating system        | Linux                            |
| Node.js                 | 24.21.0                          |
| pnpm                    | 10.0.0 via Corepack              |
| Docker Engine           | 29.9.3                           |
| Docker Compose          | v5.7.0                           |
| Database image          | PostgreSQL 17 Alpine             |
| API test port           | 3107 (temporary)                 |
| Database test host port | 55432 (temporary)                |

### Test cases

| ID    | Check                          | Expected result                                                  | Actual result                                      | Status |
| ----- | ------------------------------ | ---------------------------------------------------------------- | -------------------------------------------------- | ------ |
| P0-01 | Required CLI tools             | Git, Node, Corepack, Docker, and curl available                  | All available                                      | Passed |
| P0-02 | Node runtime                   | Node.js 22 or newer                                              | 24.21.0                                            | Passed |
| P0-03 | pnpm toolchain                 | pnpm 10.x                                                        | 10.0.0                                             | Passed |
| P0-04 | Source Git status              | Clean source working tree                                        | Clean                                              | Passed |
| P0-05 | GitHub synchronization         | origin/main equals local HEAD                                    | Exact commit match                                 | Passed |
| P0-06 | Fresh GitHub checkout          | Clone main at the verified commit; clean checkout                | Clone succeeded and commit matched                 | Passed |
| P0-07 | Frozen dependency installation | Install all five workspace projects without changing lockfile    | Completed successfully                             | Passed |
| P0-08 | TypeScript workspace checks    | Web, API, DB, and shared packages type-check                     | All passed                                         | Passed |
| P0-09 | Frontend production build      | React/Vite production build succeeds                             | Build succeeded                                    | Passed |
| P0-10 | API production build           | Hono API TypeScript build succeeds                               | Build succeeded                                    | Passed |
| P0-11 | Documentation baseline         | Required project documents exist and are non-empty               | All checked documents found                        | Passed |
| P0-12 | Workspace configuration files  | Root lockfile and Docker Compose file exist                      | Both found                                         | Passed |
| P0-13 | Docker Compose validation      | Compose configuration parses and exposes the expected DB service | Valid; service list contains db                    | Passed |
| P0-14 | PostgreSQL startup             | Isolated PostgreSQL service reaches healthy state                | Container healthy; pg_isready accepted connections | Passed |
| P0-15 | Drizzle generation             | No uncommitted schema drift                                      | No schema changes detected                         | Passed |
| P0-16 | Drizzle migration              | Committed migration applies successfully                         | Migration applied                                  | Passed |
| P0-17 | Database schema verification   | users table and Drizzle migration metadata exist                 | Both verified through SQL queries                  | Passed |
| P0-18 | Hono health endpoint           | GET /health returns expected service JSON                        | Returned status=ok and service=nexus-api           | Passed |
| P0-19 | Socket.IO handshake            | Engine.IO polling endpoint returns an open session               | Handshake returned a session ID                    | Passed |
| P0-20 | Clean-checkout integrity       | Test clone has no post-test changes                              | Working tree remained clean                        | Passed |

### Test isolation and cleanup

The script cloned the published GitHub branch into a temporary directory. It created a uniquely named Compose project, temporary PostgreSQL volume/network, and temporary API process. The test database container, volume, and network were removed after verification. The existing local development database container was not removed.

### Notes

- The dependency installation emitted a Node deprecation warning from a dependency and noted that the esbuild install script was ignored by pnpm. The subsequent TypeScript checks and production builds passed.
- The migration-generation check detected no schema drift after the committed migration was added.
- This phase validates project foundation and setup reproducibility only. It does not validate future product workflows such as authentication, chat persistence, live social APIs, analytics, or scheduled publishing.

## Feature-level checks not yet performed

- Email verification, password reset, email changes, account deletion/deactivation, and admin management.
- PostgreSQL backup/restore and production database operations.
- Browser-driven chat UI E2E, rendered screenshots, reconnect behavior through real browser tabs, load testing and formal security review.
- Presence, typing, delivery/read receipts, unread states and retention/deletion semantics.
- Social OAuth, metrics normalization, provider rate limits, and publishing.
- Scheduled-job execution, retries, idempotency, and timezone edge cases.
- Browser-level, accessibility, load, security, and end-to-end product tests.

## Test entry template

| Date       | Test ID / feature | Environment | Command or steps | Expected result | Actual result | Status  | Evidence |
| ---------- | ----------------- | ----------- | ---------------- | --------------- | ------------- | ------- | -------- |
| YYYY-MM-DD |                   |             |                  |                 |               | Pending |          |

Never mark a test as passed without recording what was run and what was observed.

## Phase 1 — Requirements and design artifact validation

**Date:** 30 November 2026
**Command:** `ARCHIVE_PHASE1_RESULTS=1 corepack pnpm test:phase1`
**Script:** [`scripts/test-phase-1.sh`](../scripts/test-phase-1.sh)
**Evidence:** [`phase-1-design-test-results.log`](evidence/phase-1-design-test-results.log)
**Tested commit:** `2996e77e7d2b61e828343a47745bad2130e9bfd3`
**Result:** **146 passed, 0 failed.**

### What the validator checks

| Area                                                                                                  |  Checks | Result                   |
| ----------------------------------------------------------------------------------------------------- | ------: | ------------------------ |
| Required Phase 1 design artifacts                                                                     |      11 | Passed                   |
| Master FR-01–FR-14 and acceptance-section/scenario mapping                                            |      42 | Passed                   |
| Master NFR-01–NFR-08 and acceptance-criteria mapping                                                  |      16 | Passed                   |
| Proposed priorities, pending status, media/provider/encryption constraints and open-decision coverage |       9 | Passed                   |
| User/admin roles and authorization principles                                                         |       5 | Passed                   |
| REST API base path, route inventory, status conventions, response correlation and idempotency         |      10 | Passed                   |
| Socket.IO event inventory, handshake, persist-before-ack and authorization principles                 |      14 | Passed                   |
| ERD presence, 12 entities, integrity/retention and conceptual-model status                            |      16 | Passed                   |
| Architecture diagram and use-case diagram presence                                                    |       5 | Passed                   |
| Risk register R-01–R-16, ownership and implementation/design distinction                              |      18 | Passed                   |
| **Total**                                                                                             | **146** | **146 passed, 0 failed** |

### Interpretation and limitations

This is a **design-artifact validation**, not a feature/runtime test. It verifies that every declared functional requirement has a draft acceptance section and scenario, all eight non-functional requirements are numbered and mapped to acceptance criteria, and the proposed design documents contain the expected coverage.

It does **not** execute registration, authentication, chat, social-provider requests, analytics calculations, drafts, scheduled publishing, or authorization behavior in the running application. Those product features remain planned. Their runtime tests belong to the phases that implement them.

At the time of this 30 November validation, the MVP, media, provider, encryption and internship/report inputs were still awaiting clarification. The 1 December follow-up below records the developer-supplied internship details and working defaults; formal department/project-head approval and remaining dependencies still keep Phase 1 in progress.

## Phase 1 follow-up — developer inputs and working defaults

**Date:** 1 December 2026
**Command:** `ARCHIVE_PHASE1_RESULTS=1 corepack pnpm test:phase1`
**Script:** [`scripts/test-phase-1.sh`](../scripts/test-phase-1.sh)
**Evidence:** [`phase-1-design-test-results.log`](evidence/phase-1-design-test-results.log)
**Tested commit:** `669a003b1bca10d57d769bb14c40c708e053c744`
**Result:** **152 passed, 0 failed.**

### Updated checks

| Area                                                                                                |  Checks | Result                   |
| --------------------------------------------------------------------------------------------------- | ------: | ------------------------ |
| Required Phase 1 design artifacts                                                                   |      11 | Passed                   |
| FR-01–FR-14 and acceptance-scenario mapping                                                         |      42 | Passed                   |
| NFR-01–NFR-08 and acceptance-criteria mapping                                                       |      16 | Passed                   |
| Scope, text-only media, provider-neutral mock strategy, encryption baseline and internship metadata |      15 | Passed                   |
| Roles and authorization principles                                                                  |       5 | Passed                   |
| REST API contract                                                                                   |      10 | Passed                   |
| Socket.IO event and authorization contract                                                          |      14 | Passed                   |
| ERD entities, integrity and conceptual-model guardrails                                             |      16 | Passed                   |
| Architecture and use-case diagrams                                                                  |       5 | Passed                   |
| Risk register and documentation integrity                                                           |      18 | Passed                   |
| **Total**                                                                                           | **152** | **152 passed, 0 failed** |

### Interpretation

The validator checks the presence and consistency of requirements, design artifacts, the working report title, internship details, the external-image-URL content policy, the provider-neutral mock approach and the recommended TLS/at-rest security baseline. It does not execute product features, connect to social networks, verify a production database's at-rest encryption, or test message encryption.

Phase 1 remains **In progress**. The department report template/deadline and formal project-head/department approval remain open; exact live social platforms and API permissions are deferred; at-rest encryption must be verified in the eventual deployment; and E2EE is excluded from the MVP.

## Phase 2 — Environment, database and API foundation verification

**Date:** 1 December 2026

**Command:** ARCHIVE_PHASE2_RESULTS=1 corepack pnpm test:phase2

**Script:** scripts/test-phase-2.sh

**Evidence:** evidence/phase-2-test-results.log

**Result:** **20 verification gates passed, 0 failed; 19 API/database automated tests passed, 0 failed.**

### Test environment

| Component               | Configuration                                 |
| ----------------------- | --------------------------------------------- |
| Runtime                 | Linux, Node.js 24.21.0                        |
| Package manager         | pnpm 10.0.0 via Corepack                      |
| Database image          | PostgreSQL 17 Alpine                          |
| Compose project         | Unique temporary nexus-phase2 project         |
| Database volume/network | Temporary project-scoped resources            |
| API port                | Random temporary high port                    |
| Database host port      | Random temporary high port, bound to loopback |

### Verification gates

| ID    | Check                                                                                       | Result              |
| ----- | ------------------------------------------------------------------------------------------- | ------------------- |
| P2-01 | Required CLI tools                                                                          | Passed              |
| P2-02 | Node.js runtime requirement                                                                 | Passed              |
| P2-03 | Local environment files ignored by Git and mode 600                                         | Passed              |
| P2-04 | Separate API/DB examples contain required configuration                                     | Passed              |
| P2-05 | Compose config valid, Postgres credentials sourced from env file, host binding is 127.0.0.1 | Passed              |
| P2-06 | Isolated PostgreSQL service reaches healthy state                                           | Passed              |
| P2-07 | Drizzle generation reports no schema drift                                                  | Passed              |
| P2-08 | Committed migration applies to empty database                                               | Passed              |
| P2-09 | Users table and Drizzle migration history exist                                             | Passed              |
| P2-10 | Seed command completes without inserting user rows                                          | Passed              |
| P2-11 | Reset command refuses to run without exact confirmation                                     | Passed              |
| P2-12 | Reset command refuses production marker before Docker invocation                            | Passed              |
| P2-13 | API/database automated Node tests                                                           | 19 passed, 0 failed |
| P2-14 | Workspace TypeScript checks                                                                 | Passed              |
| P2-15 | Workspace production builds                                                                 | Passed              |
| P2-16 | Running API liveness endpoint                                                               | Passed              |
| P2-17 | Running API readiness endpoint executes a live PostgreSQL check                             | Passed              |
| P2-18 | Socket.IO polling handshake                                                                 | Passed              |
| P2-19 | SIGTERM shutdown closes Socket.IO and database pool                                         | Passed              |
| P2-20 | Temporary database container, volume and network cleanup                                    | Passed              |

### Automated test coverage

The 19 Node tests cover PostgreSQL URL validation; API environment defaults and rejection cases; database client ping/close; request IDs and success envelopes; Zod request-body validation; malformed JSON; 404, 500 and 503 error behavior; liveness independence; healthy/unhealthy readiness; real database readiness; and idempotent graceful shutdown order.

### Isolation and limitations

The harness creates its own Compose project and named volume and removes only those resources. The developer's default Nexus Compose project/volume is not reset by the test script. The seed command intentionally adds no sample users; demo fixtures are deferred until Phase 3 establishes secure password and account lifecycle rules. The API still has no product/business routes: this phase adds the backend foundation, not authentication or user-management features.

### Existing local development service follow-up

After the isolated suite completed, the existing `nexus-db-1` Compose container was found stopped. It was recreated with the approved Compose config and its original `nexus_nexus_pgdata` volume was reused. The volume was not deleted or reset. Docker reported the service healthy on `127.0.0.1:5432`; the already-running API returned HTTP 200 from both `/health` and `/health/ready`, and readiness verified a live PostgreSQL connection.

## Phase 3 — Authentication and user management verification

**Date:** 1 December 2026

**Command:** `ARCHIVE_PHASE3_RESULTS=1 corepack pnpm test:phase3`

**Script:** `scripts/test-phase-3.sh`

**Evidence:** `evidence/phase-3-test-results.log`

**Result:** **20 verification gates passed, 0 failed; 30 automated API/database tests passed, 0 failed.**

### Test environment

| Component               | Configuration                                          |
| ----------------------- | ------------------------------------------------------ |
| Runtime                 | Linux, Node.js 24.21.0                                 |
| Package manager         | pnpm 10.0.0 via Corepack                               |
| Database                | Isolated PostgreSQL 17 Alpine                          |
| Compose project         | Randomly named `nexus-phase3` project                  |
| Database volume/network | Temporary project-scoped resources, removed after test |
| API port                | Random temporary high port                             |
| Web                     | React/Vite production build verified                   |

### Verification gates

| ID    | Check                                                                   | Result              |
| ----- | ----------------------------------------------------------------------- | ------------------- |
| P3-01 | Required CLI tools and Node.js runtime                                  | Passed              |
| P3-02 | Local environment files remain ignored and mode 600                     | Passed              |
| P3-03 | API/DB examples contain required configuration                          | Passed              |
| P3-04 | Compose config is valid, credential-driven and loopback-only            | Passed              |
| P3-05 | Isolated PostgreSQL reaches healthy state                               | Passed              |
| P3-06 | Drizzle reports no additional schema drift beyond the Phase 3 migration | Passed              |
| P3-07 | Existing migrations apply to a fresh database                           | Passed              |
| P3-08 | Users and sessions tables, foreign key and migration metadata verified  | Passed              |
| P3-09 | Development seed command inserts no default/demo account                | Passed              |
| P3-10 | Guarded DB reset still refuses missing confirmation                     | Passed              |
| P3-11 | Guarded DB reset still refuses production environment                   | Passed              |
| P3-12 | Automated API/database tests                                            | 30 passed, 0 failed |
| P3-13 | Workspace TypeScript checks                                             | Passed              |
| P3-14 | Workspace production builds                                             | Passed              |
| P3-15 | Running API liveness endpoint                                           | Passed              |
| P3-16 | Running API database-backed readiness endpoint                          | Passed              |
| P3-17 | Socket.IO remains attached to the shared API HTTP server                | Passed              |
| P3-18 | Graceful SIGTERM closes Socket.IO and database pool                     | Passed              |
| P3-19 | Temporary PostgreSQL container, volume and network cleanup              | Passed              |
| P3-20 | Auth/session/profile/socket identity integration suite                  | Passed              |

### Automated test coverage

The 30 Node tests include registration validation, lower-case email normalization, role-escalation rejection, Argon2id password-hash format, duplicate registration, generic invalid-credential responses, login and refresh-cookie flags, authenticated self-profile read/update, protected-field rejection, Origin checks, token expiry, refresh rotation, replay-triggered family revocation, logout revocation, registration/login rate limits, real Socket.IO client acceptance/rejection, rate-limiter window behavior, and all retained Phase 2 database/API/lifecycle/shared-envelope tests.

### Isolation and limitations

The harness applied the existing and new migrations to its own empty PostgreSQL database. It used a uniquely named Compose project, volume and network and removed those resources during cleanup. It did not reset or reuse the normal developer database. The real local development database migration is tracked separately in the development log after additive migration verification.

The rate limiter is in-memory and single-process; production multi-replica deployment requires a shared store. This suite is feature verification, not a penetration test, independent security audit, load test, or production deployment certification. Email verification, password reset, email changes, account deletion/deactivation, admin workflows, browser-level accessibility testing and authenticated chat events remain outside this phase.

## Phase 4 — Frontend application shell verification

**Date:** 1 December 2026

**Command:** ARCHIVE_PHASE4_RESULTS=1 corepack pnpm test:phase4

**Script:** scripts/test-phase-4.sh

**Evidence:** docs/evidence/phase-4-test-results.log

**Result:** **28 checks passed, 0 failed.**

### Verification coverage

| Area                              | Checks                                                                                                                              |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Workspace checks                  | All workspace TypeScript checks and production builds                                                                               |
| Routing                           | React Router route tree, guest routes, authenticated shell, overview/analytics/planner/chat/profile routes                          |
| Authentication boundary           | Anonymous-to-login redirect, authenticated guest-route redirect, React-memory access token, deduplicated rotating-token restoration |
| API client                        | Cookie credentials and bearer Authorization header                                                                                  |
| Token storage                     | Confirmed there is no localStorage or sessionStorage use in frontend source                                                         |
| Reusable/accessibility primitives | Semantic table headers, native modal dialog, visible keyboard focus, reduced-motion preference                                      |
| Responsive/empty states           | Tablet/mobile breakpoint and explicit analytics empty state                                                                         |
| Production route smoke checks     | Vite preview started and returned the SPA root document for /, /login, /register, /analytics, /planner, /chat, /settings/profile    |

### Additional live-service check

The already-running local API returned HTTP 200 from /health and /health/ready; readiness reported the database connection as ok.

### Limitations

This is a frontend build, static invariant, and production-route smoke suite. It is not a browser-driven end-to-end test, visual regression suite, screen-reader audit, or authenticated user journey. No demo account was created. Phase 3 remains the source of evidence for backend registration, token rotation/replay protection, profile authorization, and logout behavior. The Phase 4 route smoke test does not imply that analytics, content planning, or chat features are implemented.

## Phase 5 — Persistent direct/group chat

**Date:** 1 December 2026

**Command:** `ARCHIVE_PHASE5_RESULTS=1 corepack pnpm test:phase5`

**Script:** [`scripts/test-phase-5.sh`](../scripts/test-phase-5.sh)

**Evidence:** [`phase-5-test-results.log`](evidence/phase-5-test-results.log)

**Result:** **13 verification gates passed, 0 failed; 31 API/database automated tests passed, 0 failed.**

### Test environment and isolation

Node.js 24.21.0 and pnpm 10.0.0 via Corepack; temporary PostgreSQL 17 Alpine service with a unique Compose project, database volume, network, and random host port; temporary API port; independent Socket.IO clients connected to an ephemeral test HTTP server. The harness removed its own temporary Compose service, volume and network. It did not reset or remove the normal developer database volume.

### Verified behavior

- Drizzle schema generation reported no schema drift; all migrations applied on an empty isolated database.
- Verified `users`, `sessions`, `conversations`, `conversation_members` and `messages` tables, direct-pair uniqueness, active membership uniqueness, message idempotency and history indexes.
- Direct creation in opposite participant order returned the same conversation.
- Group creation assigned the creator as owner; non-owners could not manage membership; ownership transfer and member leave rules were enforced.
- Non-members could not read message history, pass `conversation:join`, or send messages. A removed member lost HTTP/socket access and did not receive a later message fan-out.
- Revoking a user's refresh-token family caused the next event on an already-open Socket.IO connection to return `UNAUTHENTICATED` and disconnect that socket.
- Two separately authenticated Socket.IO clients exchanged a message; sender acknowledgement and recipient event carried the persisted message.
- Repeating a send with the same sender/client UUID returned the original row; changing the content with that ID returned `IDEMPOTENCY_CONFLICT`.
- Cursor history returned stable pages and rejected invalid cursor input.
- Workspace TypeScript checks and production builds passed. The live isolated API returned successful liveness/readiness responses and shut down gracefully.

### Limitations

The integration suite exercises REST, database and independent Socket.IO clients, not a browser automation framework. The frontend chat component was type-checked and production-built; rendered UI screenshots, browser-driven sign-in-to-chat E2E, load testing and formal security review remain outstanding. The per-user 60/minute Socket.IO limiter is process-local. Presence, typing, receipts, unread counts and deletion/retention remain deferred (Phase 6 / D-12).

## Phase 6 — Chat collaboration and security

**Date:** 1 December 2026

**Command:** `ARCHIVE_PHASE6_RESULTS=1 corepack pnpm test:phase6`

**Script:** [`scripts/test-phase-6.sh`](../scripts/test-phase-6.sh)

**Evidence:** [`phase-6-test-results.log`](evidence/phase-6-test-results.log)

**Result:** **13 verification gates passed, 0 failed; 31 API/database automated tests passed, 0 failed.**

### Test environment and isolation

Node.js 24.21.0 and pnpm 10.0.0 via Corepack; temporary PostgreSQL 17 Alpine service with a unique Compose project, database volume, network and random host port; temporary API port; multiple independently authenticated Socket.IO clients. The harness removed only its own temporary Compose service, volume and network. It did not reset or remove the normal developer database volume.

### Verified behavior

- Drizzle reported no schema drift and all migrations applied to a fresh isolated database. The schema contained six tables and seven relevant uniqueness/history/receipt indexes.
- Presence snapshots/transitions were scoped to users who share active conversations. Two sockets for one user remained online when the first socket disconnected; offline was emitted only after the second disconnected.
- Typing start and stop were delivered to an authorized peer, and an un-stopped typing state expired after the 3.5-second TTL.
- A persisted message generated a per-recipient receipt. The sender received an explicit delivered receipt after client acknowledgement and a read receipt after the recipient advanced its read cursor.
- Unread count moved from 1 to 0 after reading, and from 0 to 2 after two later messages before those were read.
- An outsider could not mark messages read. Existing tests continued to verify non-member history/send denial, removed-member fan-out denial, session revocation on an open socket, duplicate-send idempotency and group ownership.
- Workspace type-checks and production builds passed. The live isolated API returned successful liveness/readiness responses and shut down gracefully.

### Limitations

The UI was type-checked and production-built but not exercised through browser automation; no rendered screenshot or authenticated browser E2E was captured. Presence, typing and rate limits are process-local; multi-node behavior and load were not tested. This is not a penetration test or formal security audit. Message bodies remain plaintext at the application layer; E2EE is not implemented. Production TLS/WSS, Secure cookie, HSTS, CSP, database/backup encryption at rest and key/restore procedures remain unverified (D-11). Retention/deletion remains pending (D-12).

## Phase 7 — Social provider integration foundation (2026-12-01)

- Verification script: `scripts/test-phase-7.sh`.
- Result: 13 gates passed, 0 failed; 34 API/database/provider fixture tests passed, 0 failed.
- Fresh PostgreSQL migrations/schema check, TypeScript, production builds, liveness/readiness and graceful shutdown verified.
- Deterministic provider fixture tests verify identities, metrics and declared capability limitations.
- Live OAuth/API credentials, provider approval, browser UI E2E and screenshots were not tested.
- Evidence: `docs/evidence/phase-7-test-results.log`.

## Phase 8 — Social analytics dashboard (2026-12-01)

- Verification script: scripts/test-phase-8.sh.
- Result: 23 gates passed, 0 failed; 34 API/database/provider fixture tests passed, 0 failed.
- Fresh isolated migration/schema, workspace type-check and production builds, API liveness/readiness and graceful shutdown verified.
- Analytics dashboard implementation checks included KPIs, comparison charts, details, refresh, and avoidance of unsupported trend claims.
- Live provider metrics and browser screenshot/E2E evidence remain pending.
- Evidence: docs/evidence/phase-8-test-results.log.

## Phase 9 — Content management and calendar (2026-12-01)

- Verification script: `scripts/test-phase-9.sh` (also `corepack pnpm test:phase9`).
- Result: 19 gates passed, 0 failed; 34 existing API/database/provider tests passed, 0 failed.
- Isolated database migration/schema verified. Content API integration assertions passed: unauthorized access, create/list/detail/edit/delete, draft/planned transition, account target ownership, invalid timezone, past planner time and cross-user access denial.
- Workspace type-checks and production builds, API liveness/readiness and graceful shutdown passed.
- Evidence: `docs/evidence/phase-9-test-results.log`.
- UI browser automation and screenshots remain unverified.

## Phase 10 — Scheduling and publishing workflow (2026-12-01)

- Verification script: `scripts/test-phase-10.sh` (also `corepack pnpm test:phase10`).
- Result (10 December 2026 rerun): 22 gates passed, 0 failed; 39 API/database/provider/security tests passed, 0 failed.
- Fresh isolated PostgreSQL schema verified. Mock scheduled publishing flow verified success, worker repeat/idempotency protection, exponential retries (5 attempts), terminal failure and manual retry.
- Workspace TypeScript checks and production builds, API liveness/readiness and graceful shutdown passed.
- Evidence: `docs/evidence/phase-10-test-results.log`.
- Browser E2E and screenshots remain outstanding.

## Phase 11 — Integration consolidation browser E2E (2026-12-10)

- Runner: `scripts/test-phase-11-e2e.sh`; command: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/brave.com/brave/brave ARCHIVE_PHASE11_E2E_LOG=1 corepack pnpm test:phase11:e2e`.
- Result: **8/8 browser tests passed — 4 Chromium and 4 Firefox.**
- Authentication journey verified registration, login, profile update persistence after reload, session restoration, logout and anonymous-route protection.
- Password recovery journey verified the forgot-password and reset-password pages in both browsers; the API lifecycle is separately database-tested in the Phase 10 suite.
- Chat journey verified direct/group conversation creation, optional image URL message, persisted messages, a second authenticated browser context and realtime read receipts.
- Planner/integration journey verified create/edit/delete, planned date, mock social-account connection, metric retrieval and analytics refresh.
- Fresh isolated PostgreSQL database and committed migrations; API readiness and Vite startup verified. API restarted between browser projects to reset only process-local registration rate-limit buckets. The normal development DB was not used or reset.
- Chromium desktop/mobile checks verified no horizontal overflow at 390x844 on workspace, chat, planner and analytics; eight sanitized screenshots are archived.
- Cleanup verified: only the runner's uniquely named Compose container, volume and network were removed.
- Evidence: `docs/evidence/phase-11-e2e-results.log` and `docs/evidence/screenshots/phase-11-*.png`.
- This suite does not verify live OAuth or live publishing; those are explicitly deferred by the current release scope decision.

## Phase 11 — Security groundwork audit and password recovery (2026-12-10)

- Audited the existing AES-256-GCM token helper and OAuth-state digest helper.
- Found that the nested token-vault test file was not included by the API workspace test script. Added the security test glob to the standard API test command.
- Standalone security tests: 4 passed, 0 failed.
- Reran the Phase 10 isolated PostgreSQL harness after the test-discovery fix and password-reset integration test: 22 gates passed, 0 failed; 39 API/database/provider/security tests passed, 0 failed; fresh migrations, type-check, production build, API readiness, mock publishing retry/idempotency and cleanup passed.
- Remaining integration gaps are documented in docs/phase-11/security-integration-audit.md: deployment-managed key configuration/rotation, AAD context binding, encrypted token persistence, one-time expiring OAuth state, PKCE/redirect policy and token lifecycle.
- No token persistence or OAuth routes were added because the current provider-neutral mock-only decision explicitly excludes storing provider secrets before a live provider is selected.
- Live social integrations: excluded from this release by the recorded mock-only scope decision; no provider-specific OAuth lifecycle is required for Phase 11 closure.

## Phase 11 — Closure verification and password recovery (2026-12-10)

- Browser runner: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/brave.com/brave/brave ARCHIVE_PHASE11_E2E_LOG=1 corepack pnpm test:phase11:e2e`.
- Result: **8/8 Playwright tests passed**: 4 Chromium and 4 Firefox. Coverage includes registration/session lifecycle, forgot-password, reset-password, chat, planner and mock analytics/social-account integration.
- API/database test suite: **39/39 passed**. Password-reset test validates equivalent known/unknown email responses, token hash storage, successful reset, replay rejection, old-session revocation and login with the new password.
- Isolated Phase 10 verification: **22/22 gates passed**, including fresh migration/schema drift validation, workspace TypeScript checks, production builds, live API readiness and cleanup.
- Mobile checks: workspace, chat, planner and analytics have no horizontal page overflow at 390x844. Eight sanitized desktop/mobile screenshots are archived.
- Evidence: `docs/evidence/phase-11-e2e-results.log`, `docs/evidence/phase-10-test-results.log`, and `docs/evidence/screenshots/`.
- Scope boundary: live OAuth and provider-token persistence are not part of the mock-only release. The live-provider scope decision is closed for this release.
- Production email: Resend delivery is implemented but requires a production `RESEND_API_KEY` and verified-sender `MAIL_FROM`. Actual production email delivery remains untested and is recorded as a Phase 13 deployment prerequisite.
- Phase 11 exit criteria are satisfied and the phase is closed. Production deployment and broader quality hardening remain in Phases 12–13.

## Phase 12 — Integration testing and quality hardening (2026-12-10)

- Browser runner: `corepack pnpm test:phase12:e2e` (Brave/Chromium and Firefox; disposable PostgreSQL).
- Final result: **18/18 Playwright tests passed** — nine Chromium and nine Firefox. Coverage includes registration/session lifecycle, password recovery, direct/group chat and receipts, planner CRUD, mock social accounts/analytics, cross-user social-account authorization, untrusted-Origin mutation rejection, anonymous-route protection, responsive layout, keyboard focus/labels and axe scans on eight routes.
- Responsive matrix: 360, 390, 768, 1024 and 1440 CSS px across workspace, chat, planner, accounts and analytics in both browsers; no horizontal document overflow.
- API/database regression suite: `ARCHIVE_PHASE10_RESULTS=1 corepack pnpm test:phase10`; **22/22 gates and 40/40 tests passed**, including stale publishing-worker lease recovery after simulated interruption. Fresh migrations, schema drift check, workspace type-check/build, API readiness, publishing retry/idempotency and cleanup passed.
- Load/reliability smoke: `ARCHIVE_PHASE12_RESULTS=1 corepack pnpm test:phase12`; **7/7 runner gates passed**. 400 requests at concurrency 10 (200 `/health`, 200 `/health/ready`) returned zero failures. Latest p95: 17.1 ms liveness, 26.3 ms readiness; threshold 1,000 ms per endpoint. Isolated DB/network/volume and API were cleaned up.
- Dependency audit: initial `pnpm audit --prod` identified two high and one moderate advisory. Updated `drizzle-orm`, `@hono/node-server` and transitive `ws`; final `corepack pnpm audit --prod` reports no known vulnerabilities. Evidence: `docs/evidence/phase-12-dependency-audit.log`.
- Security review: `docs/phase-12/security-review.md`; includes auth/session, ownership, Origin/CORS, validation/error handling, dependency and secret-handling review. Gitleaks found no leaks in the working tree or 24 available commits; a GitHub Actions workflow repeats scans on push/PR. No formal penetration test or independent security audit is claimed.
- Workspace type-check, production build, Prettier checks and `git diff --check` passed after dependency changes. The E2E runner now restarts only the isolated API between spec files to prevent cross-spec exhaustion of the real in-memory registration rate limit; production limits were not weakened.
- Accepted residual risks: this is a 30-cycle/30-second single-process Socket.IO soak, not a multi-hour or multi-node test. Manual screen-reader evaluation, production-scale/multi-node load and formal penetration testing remain outside this phase.

## 2026-12-10 — Phase 12 final verification

- `corepack pnpm test:phase10`: 22/22 gates and 40/40 API/database/provider/security tests passed; chat integration includes 30 authenticated reconnect cycles and a 30-second connected-session soak.
- `corepack pnpm test:phase12:e2e`: 18/18 Playwright tests passed across Chromium and Firefox (nine per browser). Axe scans cover eight routes and found no serious/critical violations.
- `corepack pnpm test:phase12`: 7/7 local load-runner gates and 400 HTTP requests passed with zero failures (existing bounded local smoke baseline).
- `pnpm audit --prod`: no known production dependency vulnerabilities. Gitleaks: no leaks in working tree or all 24 available commits.
- Workspace typecheck, production build, Prettier and whitespace checks passed after final edits. Production-scale capacity, manual screen-reader evaluation and formal penetration testing are not claimed.

## Phase 13 — Frontend deployment preparation (2026-12-10)

- Vercel project metadata verified for nexus-web: linked Git source ItsPinion/Nexus, Vite framework, Node.js 22.x, Preview SSO enabled, no deployments or custom domains.
- Vercel project environment-variable inventory checked without decrypting values: **0 variables configured**; production API URL and all runtime secrets remain pending.
- Local frontend production build: corepack pnpm --filter @nexus/web build — passed (TypeScript build and Vite production bundling, 499 modules).
- Added Vercel SPA rewrite for React Router direct route navigation and refresh.
- git diff --check passed. Prettier check passed after formatting the deployment and tracking documentation.
- Not run: deployed smoke/E2E, API/WebSocket production test, database migration/recovery test, production email delivery, backup restore, or rollback. No deployment was created.

## Phase 13 — API container and worker packaging (2026-12-10)

- API workspace type-check: `corepack pnpm --filter @nexus/api typecheck` — passed.
- Canonical isolated integration harness: `ARCHIVE_PHASE10_RESULTS=1 corepack pnpm test:phase10` — **22/22 gates and 40/40 API/database tests passed**; fresh PostgreSQL migration, API readiness, publishing success/retry/idempotency, stale-worker recovery and clean shutdown passed.
- API image: `docker build -t nexus-api:phase13 .` — passed using Node.js 22 and only the API workspace/dependency graph.
- API container smoke: with `PUBLISHING_WORKER_ENABLED=false`, `/health` returned HTTP 200. This liveness-only smoke used a placeholder PostgreSQL URL.
- One-shot worker smoke: applied all migrations to a disposable PostgreSQL 17 container, ran `pnpm start:worker` inside the image, received `processed: 0`, and exited successfully. The temporary database was removed.
- No Azure resources, production DB, production secrets, registry push or deployment were created.

## 2026-12-10 — Phase 13 Neon + Drizzle configuration checks

- Database environment tests: 5/5 passed, covering PostgreSQL URL validation, pooled runtime plus direct migration URLs, rejection of an invalid migration URL, and blank migration URL fallback.
- Drizzle Kit schema check: passed; 11 tables inspected and no schema changes or uncommitted migrations were generated.
- Fresh isolated PostgreSQL migration run: all committed migrations applied successfully.
- Full Phase 10 integration harness rerun after the database client changes: 22/22 gates passed; 43/43 API/database/provider/security tests passed.
- Workspace TypeScript checks passed; web/API production builds passed; isolated API liveness and database readiness checks passed.
- Prettier checks passed for the edited TypeScript and Markdown files. Diff whitespace was cleaned after the harness archived its raw terminal output.
- No Neon database was contacted. These checks validate the local PostgreSQL compatibility path and Neon connection configuration, not a live Neon project.

## 2026-12-10 — Live Neon database verification

- Neon project nexus provisioned in Singapore on PostgreSQL 17; default branch main, database nexus.
- Drizzle Kit applied all 10 committed migrations over the direct migration connection — exit code 0.
- Neon catalog lists 11 public application tables plus drizzle.__drizzle_migrations.
- Read-only SQL using the scoped nexus_app runtime role confirmed current_database() = nexus, current_user = nexus_app, and 11 public application tables.
- Local Nexus API launched with DOTENV_CONFIG_PATH=.env.neon; /health returned HTTP 200 and /health/ready returned HTTP 200 with database: ok.
- Connection credentials are stored only in ignored local .env.neon files with mode 0600; values are intentionally excluded from the log.
- This verifies Neon connectivity and schema setup. It does not verify the production API host, frontend deployment, public-domain cookie behavior, worker scheduling or backup restoration.

## 2026-12-11 — Phase 13 local deployment-path verification

- `corepack pnpm typecheck`: passed across web, API (including apps/api/server.ts and apps/api/api/socket-io.ts), database and shared packages.
- Targeted API tests: **6/6 passed** — API environment defaults/validation and publishing-worker endpoint missing-secret, invalid-token and authorized-batch behavior.
- `corepack pnpm --filter @nexus/web build`: passed; Vite transformed 499 modules and emitted the production bundle.
- Prettier initially flagged two new TypeScript files; both were formatted. The SQL migration was intentionally excluded from the Prettier check because no SQL parser is configured in this repository.
- `git diff --check`: passed.
- The first attempt to migrate a fresh database failed because migration 0010 assumed the Neon-only `nexus_app` role existed. The migration now conditionally grants adapter-table permissions when that role exists. Reran `corepack pnpm test:phase10`: **22/22 gates and 46/46 API/database/provider/security tests passed** against a fresh isolated PostgreSQL database. This included all 11 migrations, chat reconnect/presence/typing/receipt tests, publishing success/retry/idempotency, API liveness/readiness and graceful shutdown. The harness removed its temporary container, volume and network.
- Neon production schema is separate and already has all 11 committed migrations applied. No destructive database reset was run.

## 2026-12-11 — Vercel pnpm native dependency configuration

- Vercel build logs showed pnpm 10 skipped argon2/esbuild install scripts. Added them to root package.json pnpm.onlyBuiltDependencies as recommended by the build output.
- Ran `corepack pnpm rebuild argon2 esbuild`: passed.
- Ran an argon2 hash/verify smoke test from apps/api: passed.
- Workspace type-check: passed after the package-manager configuration change.

## 2026-12-17 — Publishing worker reliability and CI verification

- New GitHub Actions CI workflow provisions PostgreSQL 17 and applies the committed Drizzle migrations — passed.
- Workspace TypeScript checks — passed.
- Full workspace production build — passed.
- API/database integration suite — **46/46 passed**, including the new test that recovers a stale publishing lease, finalizes the interrupted attempt as `WORKER_INTERRUPTED`, then records the successful retry as a separate attempt.
- Worker endpoint authorization tests include missing, weak and invalid bearer secrets; authenticated bounded-batch processing passes.
- Initial repository-wide Prettier check surfaced 18 pre-existing formatting differences across unrelated application, documentation, generated migration snapshot and lock files. CI formatting validation was scoped to the worker files and workflow touched by this change; a follow-up formatting-only commit corrected the worker implementation. The final focused formatter check is part of the subsequent CI run.
- GitHub Secret Scan passed on the changes preceding the latest formatting-only commit.

## 2026-12-17 — Clerk migration Preview verification

- `corepack pnpm -r build`: passed after the Clerk migration and test-clock updates.
- Drizzle migration chain: applied successfully to the isolated Neon `nexus_preview` database, including `0011_clerk_auth`; Production `nexus` was not altered.
- API/database suite against `nexus_preview`: 41/42 passed on the first run. The only failure was the chat rate-limit boundary assertion after the remote DB-backed setup exceeded the one-minute fixed window.
- Reworked the chat test to use a dedicated limiter with an injected fixed clock, preserving the real production clock and 60-per-minute policy. Added `rate-limiter.test.ts` for 60 allowed attempts, 61st rejection and window reset.
- Focused rerun of `chat.test.ts` and `rate-limiter.test.ts` against `nexus_preview`: **2/2 passed**, including 30 reconnect cycles and the 30-second socket keep-alive soak.
- Deterministic rate-limiter unit test: passed. `git diff --check`: passed. Changed source formatting has been corrected and checked; generated Drizzle snapshots and package lock formatting are not covered by the focused source formatter command.
- Final full workspace suite after the test-clock change: **43/43 API/database tests passed**, 0 failed, against Neon `nexus_preview`. The chat transport integration test completed its reconnect/keep-alive soak successfully. Vercel Preview deployment verification remains pending.

## 2026-12-17 — Authenticated Clerk browser E2E

- Created two test-only identities in the Clerk development instance and verified both primary emails: `nexus-e2e-primary+clerk_test@example.com` and `nexus-e2e-secondary+clerk_test@example.com`. They are used only with the isolated Neon `nexus_preview` database.
- Added `@clerk/testing` and project-based `clerkSetup()` Playwright setup. Authenticated tests now use Clerk's short-lived testing sign-in tokens, avoiding new-device verification timing. No passwords are needed by the E2E helper.
- Workspace TypeScript type-check and focused Prettier checks: passed.
- Chromium E2E coverage passed: Clerk sign-in/sign-up rendering; profile persistence, session restoration and logout; axe scans on authenticated and auth screens; direct/group chat send, read receipts and reload persistence; planner CRUD, demo social account connection and metrics; owner/other-user authorization boundaries; rejected untrusted origins and anonymous access; keyboard focus; and responsive checks across five viewport widths and five routes.
- The consolidated Chromium run passed 9 of 10 cases. The remaining planner case was an overly broad Playwright locator after multiple demo accounts had been connected by earlier runs. The selector was made repeatable and the planner spec was rerun successfully (**2/2 including Clerk setup**). All current Chromium E2E cases have therefore passed across the final full-suite run and the targeted planner rerun; the consolidated suite was not rerun after this selector-only correction.
- No Production database migration or Production deployment was performed.

## 2026-12-18 — Clerk Chromium E2E follow-up

- Re-ran the consolidated Chromium suite against the local Docker PostgreSQL database (12 migrations, including the Clerk schema); Neon `nexus` was not used. Result: **9/10 passed**. Clerk setup, accessibility, auth/session lifecycle, login/register UI, direct/group chat, planner CRUD/analytics, authorization boundaries and keyboard-focus checks passed.
- The responsive route-matrix test initially timed out waiting for `#main-content` on the final direct navigation while Clerk was still restoring the session. The failure screenshot showed the Overview page after restoration; the issue was an E2E readiness timeout, not a demonstrated layout overflow.
- Increased the direct-navigation app-shell visibility wait from 10 to 20 seconds. Targeted rerun of the responsive route-matrix test plus Clerk setup: **2/2 passed**, covering 360, 390, 768, 1024 and 1440 CSS px across Overview, Chat, Planner, Social accounts and Analytics with no horizontal document overflow.
- Corrected the chat E2E helper to account for the API's idempotent direct-conversation behavior: an existing thread is selected with history instead of displaying the empty-thread state. The helper now asserts the expected recipient heading and composer. Updated README E2E instructions to match passwordless Clerk testing-token setup.
- Final consolidated Chromium run on 18 December 2026: **10/10 passed** in 3.0 minutes, including Clerk setup, authenticated and auth-screen axe scans, sign-in/profile/session restoration/logout, sign-in/sign-up rendering, direct/group chat persistence and realtime read receipts, planner CRUD/mock account/analytics, cross-user authorization and untrusted-origin rejection, the five-width/five-route responsive matrix (360, 390, 768, 1024 and 1440 CSS px), and keyboard focus. Targeted chat rerun: **2/2 passed**, including setup.
- The run used the local Docker PostgreSQL `nexus` database and the Clerk development test instance. The hosted Neon `nexus_preview` database was not used for this local suite. No Production database migration or deployment was performed.

## 2026-12-18 — Phase 1 documentation reconciliation and CI verification

- GitHub Actions Phase 1 design-artifact validator: **153 passed, 0 failed**. The validator checks required artifacts, functional/non-functional requirement mapping, current REST/Socket.IO contract wording, conceptual and implemented schema documentation, and decision/risk coverage. It does not test runtime product behavior or replace stakeholder approval.
- Full CI workflow on PR #2 passed: PostgreSQL migrations, workspace type-check, production build, API/database integration tests and focused formatting checks.
- GitHub Secret Scan passed on the reviewed branch.
- Archived evidence: `docs/evidence/phase-1-ci-validation-2026-12-18.md`.
- Formal project-head/department approval, official report template/deadline, D-12 retention approval and verification against official internship records remain open.

## 2026-12-19 — Clerk Production cutover and post-deploy smoke

- Merged Clerk authentication PR #1 into `main` as `b445becad81ebd44146e1526ebc773cafdc725e7`.
- Applied Drizzle migration 0011 to Production. The migration adds nullable unique `users.clerk_user_id`, relaxes `users.password_hash` NOT NULL for Clerk-provisioned users, and preserves all existing password hashes, user rows, legacy session rows and reset-token tables.
- Post-migration Neon verification: 6 users, 6 awaiting Clerk linking, 0 null password hashes, 12 legacy session rows, 0 reset-token rows, 12 migration journal records; latest hash matches migration 0011.
- Production Vercel API and web deployments both reached READY. API `/health` and `/health/ready`, web `/` and `/login` returned HTTP 200. API readiness reported database `ok`.
- GitHub post-merge CI run #46 passed migrations, Phase 1 validator, workspace type-check/build, API/database tests and formatting. Secret Scan #107 passed.
- Production Clerk publishable keys on web/API matched and the API live secret key is configured. No key values are recorded.
- Verification boundary: the previous 34/34 Production E2E was against the old legacy-auth deployment before cutover. It must not be counted as Clerk Production E2E. A real user sign-in, verified-email linking, logout/session restoration and Socket.IO acceptance check requires a project-controlled mailbox/account.
- Owner decisions: no separately managed backup/restore workflow (accepted risk); Clerk manages authentication email, no Nexus Resend sender required. Synthetic test account cleanup remains pending explicit approval.

## 2026-12-19 — Production Clerk login confirmation

- The project owner reported that the Production Clerk login test completed successfully and that sign-in worked as expected.
- This is a user-reported smoke-test result; no test transcript, screenshot, browser trace or automated run artifact was provided, so it is recorded as owner-confirmed rather than independently reproduced.
- This confirms the Production login flow was usable after the Clerk deployment. Existing-user verified-primary-email linking, profile persistence, logout/session restoration and authenticated API/Socket.IO behavior remain separate acceptance checks unless confirmed as part of the owner-run test.
- The earlier 34/34 Production Chromium E2E predates the Clerk cutover and must not be attributed to the Clerk application.

## 19 December 2026 — Production Clerk session-restoration investigation

**Environment:** Vercel Production web/API and Production Neon database.  
**Application revision examined:** `main` commit `2006eba0b1d36336347aa0f4a7fa8fac7177c30d`.  
**Browser evidence:** Owner-provided screenshot from `https://nexus-web-green.vercel.app`.

| Check                                              | Result                                            | Meaning                                                            |
| -------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------ |
| Vercel Production web deployment                   | READY                                             | Web deployment is available                                        |
| Vercel Production API deployment                   | READY                                             | API deployment is available                                        |
| Web `/api/v1/users/me`, no bearer token            | HTTP 401 `UNAUTHENTICATED`                        | Expected protected-route behavior; same-origin proxy reaches Hono  |
| Clerk publishable key Frontend API host            | `clerk.nexus-web-green.vercel.app`                | Host extracted from the deployed `pk_live_` key                    |
| Vercel web project custom domains                  | Only `nexus-web-green.vercel.app`                 | No custom domain is configured on the web project                  |
| Production browser session restore                 | Stuck on loading screen                           | Clerk session restoration did not complete in the observed session |
| Authenticated profile request in selected API logs | Not observed                                      | Does not prove the authenticated API stage was reached             |
| Production runtime error query                     | No error clusters returned in the selected window | Does not rule out a client-side Clerk/FAPI failure                 |

**Conclusion:** Clerk Production authentication is not verified. The current key points at a Frontend API hostname under `vercel.app`, while the owner has no domain/DNS control. Clerk's official Production instructions require a domain the owner controls. The exact failed Clerk network request remains unconfirmed because a browser console/network trace was not captured.

**Related test evidence:** The isolated PostgreSQL 17 API suite passed 43/43 tests using deterministic test authentication. The local Chromium Clerk suite passed 10/10. Neither is Production Clerk browser evidence. The earlier 34/34 Production E2E run used legacy authentication before the Clerk cutover.

**Data safety:** No Production records, accounts, sessions, identity mappings or environment variables were changed during this investigation. No manual `clerk_user_id` update or synthetic-user cleanup was performed.

**Follow-up required:** Use a supported owner-controlled domain for Clerk Production, redeploy matching Clerk keys, then capture successful browser initialization, authenticated profile access, verified-email identity linking, session restoration/logout and Socket.IO/chat behavior. The documentation-only commits that follow this entry must pass the repository CI and Secret Scan workflows; no application test result is inferred from this documentation change.

## 19 December 2026 — Documentation baseline CI and secret-scan result

**Tested documentation baseline:** `main` commit `9c5d90840aafa9f388665da1b5325bb2eaf54536`.

| Workflow    |  Run | Result |
| ----------- | ---: | ------ |
| CI          |  #63 | Passed |
| Secret Scan | #130 | Passed |

CI #63 completed the Phase 1 design-artifact validator, database migration step, workspace TypeScript check, workspace production build and API/database test step successfully. Secret Scan #130 completed successfully. The tested commit changed documentation only; this result does not claim a new application-code or Production Clerk browser verification. Follow-up metadata-only documentation changes are committed after this tested baseline and trigger their own GitHub Actions runs.

## 19 December 2026 — Hosted Vercel demo smoke after Clerk Development key alignment

**Commit:** `main` application/documentation baseline `335070b61c7c9250cfbec0c5c53a1cb1273663d8`.  
**Vercel:** web `dpl_6iuAoVn9sLGFsVkHEoUck1WzGZvh`; API `dpl_4dqxxaZRdNxDahCEEQzML4K7XLxG`. Both deployments reached READY.

The web Production publishable key initially remained `pk_live_` while the API Production publishable/secret keys were already `pk_test_`/`sk_test_`. Updated the web Production `VITE_CLERK_PUBLISHABLE_KEY` to the exact Development publishable key used by the API and redeployed both projects. The deployed JavaScript bundle contains a `pk_test_` key embedding `main-sawfly-3461.clerk.accounts.dev`.

| Smoke check                                               | Result                                |
| --------------------------------------------------------- | ------------------------------------- |
| Web root, `/login`, `/register`                           | HTTP 200                              |
| API `/health`                                             | HTTP 200                              |
| API `/health/ready`                                       | HTTP 200; Neon database `ok`          |
| Same-origin `GET /api/v1/users/me`, no bearer token       | HTTP 401 `UNAUTHENTICATED` (expected) |
| Same-origin `GET /api/v1/conversations`, no bearer token  | HTTP 401 `UNAUTHENTICATED` (expected) |
| Vercel runtime error summaries, selected 30-minute window | No runtime errors returned            |

Vercel runtime logs confirmed the smoke requests reached the new API deployment. The unauthenticated 401s are authorization-boundary checks, not successful authenticated profile requests.

**Not run in this pass:** signed-in browser sign-in, verified-email account linking, profile update/reload, session restore/logout, authenticated REST, and Socket.IO/chat. These remain open; no signed-in browser or Clerk token was available to this Vercel HTTP-fetch smoke harness.

**Environment classification:** The Vercel deployment target is Production, but the configured Clerk instance is Development. This is a hosted demonstration/test configuration only. Clerk Development has a relaxed security posture and is not suitable for real production workloads. A separate Clerk Production rollout still needs an owner-controlled domain and DNS records.

**Data safety:** No database migration or Production user/profile/session/identity-link write was performed.

## 19 December 2026 — Remote branch content reconciliation

**Repository:** `ItsPinion/Nexus`  
**Target:** `main`

| Area             | Compared file contents                                                                                                                                                          | Result                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 1          | Data model, role/permission model, acceptance criteria, open decisions, proposed scope, Phase 1 README, Socket.IO contract, Phase 1 evidence, CI workflow and Phase 1 validator | Matching file blob SHAs on main and `docs/phase-1-technical-review`                                                                      |
| Clerk API        | Auth middleware/service/tests, chat socket, publishing routes, social routes and API server                                                                                     | Matching file blob SHAs on main and `feat/clerk-auth-migration`                                                                          |
| Clerk data model | Migration 0011 and Drizzle user schema                                                                                                                                          | Matching file blob SHAs                                                                                                                  |
| Clerk web        | Auth context, auth page, app bootstrap, app router, API client and app shell                                                                                                    | Matching file blob SHAs                                                                                                                  |
| Clerk E2E        | Playwright config, helper, auth/chat/security specs                                                                                                                             | Matching file blob SHAs                                                                                                                  |
| Phase 13         | Deployment architecture, operations runbook, Neon setup and Production smoke report                                                                                             | Historical branch files are older snapshots; current main documents are newer and have been reconciled with valid implementation details |

**PR state:** PR #1, #2 and #3 are merged; GitHub reports zero open PRs. Four remote branches are present including `main`.

**Important interpretation:** GitHub compare ahead/behind numbers describe commit ancestry after branch divergence; they are not a file-level statement that those PR changes are absent from main. Direct blob comparisons of the source/Phase 1 files listed above confirm that the main branch already contains those changes.

No local working tree was force-pushed or overwritten. No historical branch was deleted.

## 19 December 2026 — Main-branch reconciliation CI

**Verified baseline commit:** `f90d9827b45ca1e89d5cb969998a37cb20429387`.

| Workflow    |  Run | Result |
| ----------- | ---: | ------ |
| CI          |  #86 | Passed |
| Secret Scan | #153 | Passed |

CI #86 completed Phase 1 design validation, PostgreSQL migration application, workspace type-check, production build, API/database integration tests and the focused formatting check. Secret Scan #153 completed successfully. This verifies the branch-reconciliation documentation baseline; it does not replace the pending signed-in hosted Clerk browser journey.

## 20 December 2026 — v1.0.0 release validation

**Scope:** Release documentation and version metadata on top of the consolidated main application baseline. No application runtime behavior or database schema was changed for this release-preparation pass.

| Check                                   | Command / method                                                                                                 | Result                                                                                                                                                                                                                                    |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace version alignment             | Inspect root, web, API, DB and shared package manifests                                                          | All five packages report version 1.0.0.                                                                                                                                                                                                   |
| Lockfile consistency                    | corepack pnpm install --lockfile-only --ignore-scripts; corepack pnpm install --frozen-lockfile --ignore-scripts | Completed; frozen install reports the lockfile is up to date.                                                                                                                                                                             |
| Changed-file formatting                 | Prettier check on all release-touched Markdown and package manifests                                             | Passed.                                                                                                                                                                                                                                   |
| Workspace type-check                    | corepack pnpm typecheck                                                                                          | Passed for web, API, DB and shared packages.                                                                                                                                                                                              |
| Production build                        | corepack pnpm build                                                                                              | Passed for web, API, DB and shared packages. The Vite build reports the existing large-chunk advisory; it does not fail the build.                                                                                                        |
| Phase 1 design validator                | corepack pnpm test:phase1                                                                                        | 153 passed, 0 failed.                                                                                                                                                                                                                     |
| Phase 2 isolated database/API harness   | ARCHIVE_PHASE2_RESULTS=1 corepack pnpm test:phase2                                                               | 20 gates passed, 0 failed. Fresh disposable PostgreSQL; full migrations applied; no schema drift; seed stayed empty; reset safety guards passed; API health/readiness and Socket.IO smoke passed; graceful shutdown passed.               |
| Nested API/database integration suite   | Executed by the Phase 2 harness                                                                                  | 43 passed, 0 failed. Includes Clerk identity-link rules, protected routes, Socket.IO authentication, chat membership/history/receipts, worker recovery and provider security primitives.                                                  |
| Cleanup                                 | Phase 2 harness cleanup                                                                                          | Temporary database container, volume, network and API process removed.                                                                                                                                                                    |
| Repository-wide optional format command | corepack pnpm run format:check                                                                                   | Reports 24 formatting warnings in older existing files, including files outside this release diff. This optional whole-repository command is not the CI formatting gate. All files changed for v1.0.0 passed the targeted Prettier check. |

**Live hosted smoke recheck:** the deployed web root returned HTTP 200; API /health returned HTTP 200; API /health/ready returned HTTP 200 with database status ok. An invalid Socket.IO token was rejected with UNAUTHENTICATED. Both Vercel Production deployment records were READY from the same consolidated main source baseline. These checks are infrastructure/auth-boundary evidence, not a hosted signed-in browser acceptance test.

**CI baseline:** the consolidated main commit 563390a had successful GitHub CI and Secret Scan runs. CI completed Phase 1 validation, migrations, workspace type-check/build, API/database tests and the workflow's focused Prettier check. The release changes are documentation/version metadata only; GitHub Actions will run again on the release push.
