# Evidence Register

Store report evidence in this folder or link to a stable location in the repository. Use descriptive filenames with ISO dates, for example 2026-12-04-chat-message-flow.png.

Do not commit secrets, live access tokens, personal messages, private emails, or unredacted user data.

## Evidence captured

| Evidence ID | Item                                                          | Date / commit        | Location                                                 | What it proves                                                                                                                     |
| ----------- | ------------------------------------------------------------- | -------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| E-013       | Phase 0 automated clean-checkout verification log             | 2026-11-30 / 79fff6e | `phase-0-test-results.log`                               | 20 foundation checks passed with 0 failures                                                                                        |
| E-014       | Initial PostgreSQL/Drizzle migration                          | 2026-11-30 / 0c59857 | `../../packages/db/drizzle/0000_special_enchantress.sql` | Initial users table schema migration is committed                                                                                  |
| E-015       | Initial Phase 1 requirements/design validator output          | 2026-11-30 / 2996e77 | `phase-1-design-test-results.log`                        | 146 design-artifact checks passed; no runtime product features were tested                                                         |
| E-016       | Updated Phase 1 baseline and requirements validator           | 2026-12-01 / 669a003 | `phase-1-design-test-results.log`                        | 152 design-artifact checks passed after recording internship details and working defaults; no runtime product features were tested |
| E-017       | Phase 2 environment, database and API foundation verification | 2026-12-01           | `phase-2-test-results.log`                               | 20 integration gates and 19 API/database tests passed; isolated PostgreSQL, migration, readiness and shutdown verified             |
| E-018       | Phase 3 authentication and user-management verification       | 2026-12-01           | `phase-3-test-results.log`                               | 20 gates and 30 tests passed; registration, sessions, profile auth, rate limits, Socket.IO auth, migration and builds verified     |
| E-019       | Phase 3 authentication/session design record                  | 2026-12-01           | `../phase-3/authentication-design.md`                    | Documents accepted developer-approved defaults, API routes, session security and deferred policies                                 |
| E-020       | Phase 3 sessions table migration                              | 2026-12-01           | `../../packages/db/drizzle/0001_tearful_warpath.sql`     | Adds session family/token hashes, expiry, rotation/revocation fields, indexes and user foreign key                                 |
| E-021       | Phase 4 frontend application-shell verification               | 2026-12-01           | phase-4-test-results.log                                 | 28 checks passed; workspace type-check/build, auth route boundaries, UI invariants and seven production SPA routes verified        |
| E-022       | Phase 4 frontend routing/session/UI decision                  | 2026-12-01           | ../decision-log.md (ADR-016)                             | Records approved React Router v7, in-memory auth context, existing Tailwind UI primitives and honest module placeholders           |

The Phase 4 shell and authentication/profile routes are implemented. Rendered screenshots and browser-driven sign-in, registration, and profile evidence are still pending; the current Phase 4 log records build and production-route smoke checks rather than visual/browser testing.

## Evidence to collect

| Evidence ID | Item                                       | When to capture                  | Status                                                                       |
| ----------- | ------------------------------------------ | -------------------------------- | ---------------------------------------------------------------------------- |
| E-001       | Initial repository and project structure   | Foundation milestone             | Structure committed; screenshot pending                                      |
| E-002       | Frontend workspace screenshot              | First runnable UI milestone      | Pending                                                                      |
| E-003       | Hono health endpoint response              | API foundation                   | Verified in Phase 0 log; screenshot pending                                  |
| E-004       | Database ER diagram and migration output   | Database schema milestone        | Initial migration verified; ER diagram pending                               |
| E-005       | Authentication flow                        | Authentication milestone         | API, integration test log and screens implemented; screenshot pending        |
| E-006       | One-to-one chat and realtime delivery      | Chat milestone                   | Pending                                                                      |
| E-007       | Group chat, presence, and read receipts    | Chat milestone                   | Pending                                                                      |
| E-008       | Analytics dashboard with known sample data | Analytics milestone              | Pending                                                                      |
| E-009       | Content calendar and scheduling behavior   | Scheduling milestone             | Pending                                                                      |
| E-010       | Social provider integration evidence       | When provider access is approved | Pending                                                                      |
| E-011       | Test suite / final validation results      | Testing milestone                | Phase 0–4 verification logs recorded; browser-driven UI/E2E evidence pending |
| E-012       | Final running application demonstration    | Final milestone                  | Pending                                                                      |

## Evidence entry template

- **Evidence ID:**
- **Date captured:**
- **Feature / milestone:**
- **Filename or link:**
- **What it demonstrates:**
- **Environment / commit:**
- **Redactions applied:**

| E-023 | Phase 5 isolated PostgreSQL, API and Socket.IO integration test log | 2026-12-01 | `phase-5-test-results.log` | 13 phase gates and 31 API/database tests passed; migrations, authorization, two-client delivery, pagination, idempotency, workspace builds and API readiness verified |
| E-024 | Phase 5 additive chat schema migration | 2026-12-01 | `../../packages/db/drizzle/0002_bored_post.sql` | Adds direct/group conversation, active membership and persisted text-message schema with indexes and foreign keys |
| E-025 | Phase 5 working decisions | 2026-12-01 | `../decision-log.md` (ADR-017) | Records provisional direct/group governance, message persistence, idempotency, pagination and transport defaults |

Phase 5 includes REST/database/Socket.IO integration evidence and a production build of the chat UI. Browser-driven UI tests and rendered screenshots have not been captured. The test log identifies exactly what the automated checks prove and what remains unverified.

| E-026 | Phase 6 isolated PostgreSQL, collaboration and security integration test log | 2026-12-01 | `phase-6-test-results.log` | 13 phase gates and 31 API/database tests passed; presence, typing, receipts, unread counts, authorization, migrations, workspace builds and API readiness verified |
| E-027 | Phase 6 chat security/collaboration model | 2026-12-01 | `../phase-6/security-model.md` | Defines delivered/read, presence/typing, unread-count, process-local and deployment-encryption boundaries |
| E-028 | Phase 6 per-recipient message receipt migration | 2026-12-01 | `../../packages/db/drizzle/0003_odd_zeigeist.sql` | Adds unique message/recipient receipts, delivery/read timestamps and unread-query indexes |

Phase 6 evidence verifies REST/database/Socket.IO collaboration with independent authenticated clients and a production build. It does not claim browser-driven UI E2E, screenshots, multi-node presence, production TLS/at-rest configuration, E2EE, load testing or a formal security audit.

| E-029 | Phase 7 mock social-provider integration verification | 2026-12-01 | `phase-7-test-results.log` | 13 gates and 34 API/database/provider fixture tests passed; fresh migration, type-check, builds and API readiness/shutdown verified |
| E-030 | Phase 7 social account schema migration | 2026-12-01 | `../../packages/db/drizzle/0004_chubby_captain_universe.sql` | Persistent social account metadata schema and ownership indexes |

Phase 7 evidence is mock-provider based. OAuth callback/state handling, live provider permissions, token storage/refresh, publishing, browser screenshots and browser E2E remain unverified.

| E-031 | Phase 8 analytics dashboard verification | 2026-12-01 | phase-8-test-results.log | 23 gates and 34 API/database/provider fixture tests passed; fresh migration, type-check, builds and API readiness/shutdown verified |

Phase 8 uses mock snapshots and no historical comparisons. Live provider data, browser E2E and screenshot evidence remain unverified.

| E-032 | Phase 9 content management/calendar verification | 2026-12-01 | `phase-9-test-results.log` | 19 gates and 34 existing API tests passed; draft CRUD, planned-state transitions, validation and ownership isolation integration flow passed |

| E-033 | Phase 10 scheduling and mock publishing verification | 2026-12-01 | `phase-10-test-results.log` | 21 gates and 34 API tests passed; queue, worker, retries, failure, manual retry and idempotency flow passed |

| E-034 | Phase 11 live-provider readiness audit | 2026-12-01 | `../phase-11/live-integration-readiness.md` | Provider onboarding and security/access gates documented; no live integration claimed |

- E-035: Phase 11 provider-neutral security primitives tests — `apps/api/src/social/security/token-vault.test.ts` (4 tests)

## External image URL change (1 December 2026)

Schema and API validation were checked against fresh isolated PostgreSQL migrations through Phase 10. Phase 9's isolated suite was rerun and reported 19 passed, 0 failed. Phase 10's isolated suite was rerun and reported its 34 API/database tests passing, workspace typechecks/builds, and scheduling/content integration gates passing. See the archived Phase 9 and Phase 10 logs. No browser screenshots were captured.
