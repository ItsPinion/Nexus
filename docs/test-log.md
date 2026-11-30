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

- Registration, login, refresh-token lifecycle, logout, and authorization.
- PostgreSQL backup/restore and production database operations.
- Socket authentication and two-client message delivery/persistence.
- Direct/group chat access control, reconnect behavior, ordering, presence, and read receipts.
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

| Area | Checks | Result |
| --- | ---: | --- |
| Required Phase 1 design artifacts | 11 | Passed |
| FR-01–FR-14 and acceptance-scenario mapping | 42 | Passed |
| NFR-01–NFR-08 and acceptance-criteria mapping | 16 | Passed |
| Scope, text-only media, provider-neutral mock strategy, encryption baseline and internship metadata | 15 | Passed |
| Roles and authorization principles | 5 | Passed |
| REST API contract | 10 | Passed |
| Socket.IO event and authorization contract | 14 | Passed |
| ERD entities, integrity and conceptual-model guardrails | 16 | Passed |
| Architecture and use-case diagrams | 5 | Passed |
| Risk register and documentation integrity | 18 | Passed |
| **Total** | **152** | **152 passed, 0 failed** |

### Interpretation

The validator checks the presence and consistency of requirements, design artifacts, the working report title, internship details, the text-only content policy, the provider-neutral mock approach and the recommended TLS/at-rest security baseline. It does not execute product features, connect to social networks, verify a production database's at-rest encryption, or test message encryption.

Phase 1 remains **In progress**. The department report template/deadline and formal project-head/department approval remain open; exact live social platforms and API permissions are deferred; at-rest encryption must be verified in the eventual deployment; and E2EE is excluded from the MVP.
