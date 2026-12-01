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
- Result: 21 gates passed, 0 failed; 34 existing API/database/provider tests passed, 0 failed.
- Fresh isolated PostgreSQL schema verified. Mock scheduled publishing flow verified success, worker repeat/idempotency protection, exponential retries (5 attempts), terminal failure and manual retry.
- Workspace TypeScript checks and production builds, API liveness/readiness and graceful shutdown passed.
- Evidence: `docs/evidence/phase-10-test-results.log`.
- Browser E2E and screenshots remain outstanding.
