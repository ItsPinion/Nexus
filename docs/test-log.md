# Test and Verification Log

Record the exact command, environment, scope, result, and date. A successful build is not evidence that a feature works end-to-end.

## Phase 0 — Full clean-checkout verification

**Date:** 30 November 2026  
**Command:** `ARCHIVE_PHASE0_RESULTS=1 corepack pnpm test:phase0`  
**Script:** [`scripts/test-phase-0.sh`](../scripts/test-phase-0.sh)  
**Evidence:** [`phase-0-test-results.log`](evidence/phase-0-test-results.log)  
**Verified commit:** `2faa7cb7b3199473ac7708761e1e743fd27bd839`  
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
