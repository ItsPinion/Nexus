# Feature and Implementation Status

**Last verified:** 18 December 2026 (Clerk migration, 43/43 API/database tests on `nexus_preview`, 10/10 local Chromium E2E tests, workspace type-check)
**Verified Phase 0 repository commit:** `79fff6e5dadcb7f3672457d3477ba85bf1639b88`
**Interpretation:** Implemented means code exists; verified means a check was run and passed. Planned product features are not complete.

## Authentication migration — 18 December 2026

- Replaced Nexus-owned password hashing, access/refresh token issuance, refresh-cookie rotation and password-reset endpoints with Clerk. Clerk session tokens are JWTs issued by Clerk; Nexus no longer signs or manages its own JWTs or refresh sessions.
- The frontend uses @clerk/react; the Hono API uses @clerk/backend verifyToken; Socket.IO uses the same Clerk session identity.
- Migration 0011_clerk_auth retains existing users.id values and roles, adds nullable unique clerk_user_id, and removes the password hash, sessions, and password_reset_tokens tables.
- Existing Nexus users are linked at first Clerk sign-in only when Clerk reports a verified primary email matching the existing account email. API tests cover verified linking, unverified rejection and conflicting identity protection.
- The Clerk development/test instance is configured for Preview. Production remains on the legacy authentication deployment; no Production schema migration or Clerk cutover has been performed.
- Local validation on 18 December: full Chromium browser suite **10/10 passed**, including sign-in/profile persistence/session restoration/logout, chat/read receipts, planner, authorization, accessibility and responsive coverage. Workspace type-check and focused Prettier checks passed; the API/database suite previously passed 43/43 against Neon `nexus_preview`.

## Project foundation

| Area                     | Current state                                                                                                                                   | Verification                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| GitHub repository        | Created and synchronized with local main                                                                                                        | Phase 0 confirmed origin/main equals the tested commit                                |
| pnpm monorepo            | Implemented with web, API, DB, and shared workspaces                                                                                            | Frozen-lockfile installation passed from a clean GitHub clone                         |
| React/Vite app           | Clerk sign-in/sign-up components, protected profile, React Router v7 routes, responsive shell, live chat, analytics and content-planner modules | Phase 5: workspace type-check/build passed; chat component included                   |
| Tailwind CSS integration | Implemented through the Vite plugin; shared UI primitives and responsive shell styles added                                                     | Phase 4 production build and responsive/accessibility invariant checks passed         |
| Hono API                 | Clerk session verification, Nexus profile mapping, protected conversation creation/list, group membership and cursor-paginated message history  | Phase 5 API/database integration suite passed                                         |
| Socket.IO server         | Per-event session validation, authenticated user rooms, message fan-out, multi-socket presence, ephemeral typing, receipt and unread events     | Phase 6 independent authenticated client tests passed                                 |
| PostgreSQL configuration | PostgreSQL 17 Compose service uses package-local credentials and loopback-only host binding                                                     | Compose config, isolated container health and production reset guard passed           |
| Drizzle database package | Managed PostgreSQL client plus Clerk-linked users, conversations, active members, text messages and per-recipient receipts schema/migrations    | Phase 6 additive migration and receipt indexes verified on fresh PostgreSQL           |
| Shared validation        | Health schema plus shared API success/error envelope schemas implemented                                                                        | TypeScript checks and API envelope tests passed                                       |
| Project documentation    | Plan, charter, requirements, architecture, decisions, logs, and report preparation docs implemented                                             | Required docs present in clean checkout                                               |
| Phase 0 verification     | Repeatable clean-checkout test script implemented                                                                                               | 20 checks passed, 0 failed                                                            |
| Phase 2 verification     | Environment, Compose, migration, seed/reset safety, API and lifecycle test harness implemented                                                  | 20 verification gates and 19 automated tests passed, 0 failed                         |
| Phase 3 verification     | Auth/profile/session lifecycle, Socket.IO auth, migration and workspace verification harness implemented                                        | 20 verification gates and 30 automated tests passed, 0 failed                         |
| Phase 4 verification     | Responsive shell, route guards, shared auth/API client and reusable UI primitives                                                               | 28 checks passed, 0 failed; workspace builds and production-route smoke checks passed |
| Phase 5 verification     | Chat schema, REST authorization, Socket.IO events, pagination, group governance and chat UI                                                     | 13 phase gates and 31 API/database tests passed; workspace builds passed              |
| Phase 6 verification     | Presence, typing, delivered/read receipts, unread state, session and membership authorization, and security notes                               | 13 phase gates and 31 API/database tests passed; workspace builds passed              |

## Product features

| Feature                        | State           | Notes                                                                                                                        |
| ------------------------------ | --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Registration and login         | Verified locally | Clerk React sign-in/sign-up; authenticated Chromium sign-in and dedicated auth-screen rendering passed. Preview browser E2E remains pending |
| Session lifecycle              | Clerk-managed   | Clerk owns browser session cookies/JWT renewal and sign-out; Nexus no longer has an app-owned refresh cookie or refresh endpoint. Preview session lifecycle check remains pending |
| User profile management        | Verified locally | Authenticated profile read/update and persistence passed in the Clerk browser journey; only displayName is editable and self-scoped. Preview E2E remains pending |                                            |
| Social account connection      | Verified (mock) | Deterministic demo identities connect/disconnect; no live OAuth                                                              |
| Social metric ingestion        | Verified (mock) | Deterministic fixture metrics; no live provider API calls                                                                    |
| Analytics charts               | Verified (mock) | KPI aggregation, charts, metric details and refresh use fixture snapshots                                                    |
| Post drafts                    | Verified        | Text CRUD with optional image URL, target validation, draft/planned state, calendar and ownership checks (Phase 9)           |
| Post publishing                | Verified (mock) | Queue/worker uses mock publisher; live platform/API access deferred                                                          |
| Post scheduling                | Verified (mock) | PostgreSQL job queue, worker, locking, idempotency, retries, failure/manual retry, scheduler state and planner UI (Phase 10) |
| One-to-one chat                | Verified        | One persistent conversation per unique user pair; authenticated REST history and Socket.IO text messages                     |
| Group chat                     | Verified        | Owner-managed membership, ownership transfer, member leave and active-member authorization                                   |
| Message image URLs             | Verified        | Optional validated HTTP(S) image URL persisted with text messages; no file hosting                                           |
| Message delivery/read receipts | Verified        | Persisted per recipient; delivered means explicit client acknowledgement; read advances through a message cursor             |
| Online presence                | Verified        | Multiple authenticated sockets per user; scoped to active-conversation peers; single-process in-memory state                 |
| Typing indicators              | Verified        | Authorized ephemeral state; 3.5-second expiry; process-local rate limit                                                      |
| Unread state                   | Verified        | Derived from unread receipt rows; sidebar badge and live count updates                                                       |
| Message encryption             | Design baseline | No application-layer encryption/E2EE; production TLS and at-rest encryption remain unverified (D-11)                         |
| Media/object storage           | Excluded        | External URL references allowed; no uploads or dedicated media storage                                                       |

## Current limitations

The repository includes Clerk authentication integration, a responsive routed application shell, persistent direct/group chat, collaboration, analytics, mock social accounts, content planning and mock publishing. The new Clerk browser suite passes locally against Docker PostgreSQL with a Clerk development test instance (10/10 Chromium checks); authenticated browser verification against the deployed Vercel Preview and Neon `nexus_preview` remains pending. Production continues to run the legacy authentication deployment until a backed-up, approved Clerk cutover. Nexus no longer implements its own refresh-cookie/session lifecycle on the Clerk branch; Clerk owns browser session renewal and logout. Live social-provider operations are out of scope for this release; provider-specific token security remains future integration work. Message edits/deletes, binary uploads/media storage and E2EE are excluded. Optional external image URL references are supported for posts and messages. Presence/typing are process-local and require shared infrastructure for multi-node deployment. Production TLS/at-rest encryption has not been verified (D-11); account deletion and retention remain pending (D-12). Email verification, email changes and admin management are delegated to Clerk or deferred.

Phase 0 and Phase 2 verify setup/backend foundations; Phase 3 verifies the implemented authentication behavior in an isolated test environment. These suites do not constitute a formal security audit, penetration test, load test, production deployment, or certification of production readiness. The initial rate limiter is in-memory and single-process.

Update this table whenever a feature changes state, and link relevant tests and evidence from the development/test logs.

## Requirements and design baseline

| Area                            | Current state                                                                                                 | Verification                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Proposed MVP priority           | Recommended working order recorded; project-head/department sign-off pending                                  | Included in updated Phase 1 design validator                                |
| FR-01–FR-14 acceptance criteria | Draft acceptance scenarios documented                                                                         | All 14 requirement mappings passed the Phase 1 validator                    |
| NFR-01–NFR-08 criteria          | Draft non-functional gates documented                                                                         | All 8 criteria passed the Phase 1 validator                                 |
| Roles and permissions           | Draft user/admin matrix; detailed policy pending approval                                                     | Role, default-deny, ownership and membership checks passed                  |
| REST API contract               | Working chat routes: conversation list/create, member changes, cursor history and derived unreadCount         | Phase 6 API/database integration tests passed                               |
| Socket.IO event contract        | Authenticated messaging, presence/typing, delivery/read receipts and unread state events                      | Phase 6 independent authenticated socket-client tests passed                |
| ER model                        | Conceptual ERD plus users, sessions, conversations, members, messages and per-recipient receipts              | Additive migrations 0002/0003; analytics/posting entities remain conceptual |
| Risks and open decisions        | Initial 16-item risk register and 17-item decision register; internship details and working defaults recorded | Updated register coverage checks passed                                     |

**Important:** Phase 1 remains in progress pending formal project-head/department approvals and remaining requirements. Phases 3–10 are implemented and runtime-tested under provisional developer working defaults, not external stakeholder approval. Automated mock publishing/scheduling is verified; live provider integrations remain planned.

## Phase 7 — Social provider integration foundation

- **Status:** Complete for deterministic mock integration; live OAuth/provider access is not implemented or claimed.
- **Delivered:** Provider fixture adapter, capability boundary, persistent account connect/disconnect workflow, normalized mock metrics, authenticated routes and account UI.
- **Limitations:** No OAuth callback/state flow, real token storage, live provider SDK/API, real publishing or refresh-token lifecycle. Phase 11 browser tests verify the deterministic mock account/metrics UI only.

## Phase 8 — Social analytics dashboard

- **Status:** Complete; deterministic mock data only.
- **Delivered:** Combined audience/account KPIs, mean reported engagement rate, content counts, account-level Recharts comparisons, normalized detail display, and fetch-all refresh.
- **Honest data handling:** No trends or date comparisons are inferred from single snapshots.
- **Evidence:** docs/evidence/phase-8-test-results.log.

## Phase 9 — Content management and calendar

- **Status:** Complete and integration-tested; text content with optional external image URLs.
- **Delivered:** Persistent draft CRUD, account targeting, timezone-aware planned dates, draft/planned state, editor/preview, responsive monthly calendar and list.
- **Validation:** Future-only planner dates, IANA timezone validation, active account ownership and per-user post ownership.
- **Evidence:** `docs/evidence/phase-9-test-results.log`.

## Phase 10 — Scheduling and publishing workflow

- **Status:** Complete and integration-tested (mock publisher).
- **Delivered:** Persistent PostgreSQL publishing jobs and attempts, due-job worker, locking, idempotency, state transitions, retry/backoff, terminal failure, manual retry and mock execution.
- **Evidence:** `docs/evidence/phase-10-test-results.log`.
- **Limitations:** Real provider publishing remains deferred to Phase 11 and platform permissions. Planner CRUD and planned-date browser verification plus a planner screenshot are captured in Phase 11 evidence.

## Phase 11 — Integration consolidation

- **Status:** Complete — 8/8 browser E2E tests passed across Chromium and Firefox; password recovery verified; mock-only social integration scope recorded. Production email sender configuration is a deployment prerequisite, not an unfinished Phase 11 code task.
- **Browser verification:** 8/8 Phase 11 Playwright tests passed across Chromium and Firefox using isolated PostgreSQL, including forgot-password and reset-password screens.
- **API verification:** At Phase 11 closure, the database-backed suite passed 39/39 tests and the Phase 10 harness passed 22/22 gates; includes hashed/single-use reset token, expiry, enumeration safety, session revocation and new-password login.
- **Delivered evidence:** Authentication/session lifecycle, password recovery, direct and group chat, realtime receipts, planner CRUD, mock social account/metrics, analytics refresh, and sanitized workspace/chat/planner/analytics screenshots.
- **UI correction:** Overview cards now accurately describe implemented modules and mock-data limitations.
- **Account recovery:** Expiring single-use password-reset tokens are stored as SHA-256 hashes; generic responses and IP/email rate limits mitigate enumeration and abuse; successful resets revoke existing sessions. Resend is used for production email, while local development logs the link.
- **Security groundwork:** AES-256-GCM encryption and OAuth-state digest helpers are tested and included in the standard API suite. They remain unused until a live social provider is selected; no OAuth flow is required for the current mock-only release.
- **Live social integration:** Explicitly out of scope for this release. Deterministic mock provider only; no live OAuth credentials, provider API calls or live publishing are implemented or claimed.

## Phase 12 — Integration testing and quality hardening

- **Status:** Complete for the defined local integration/quality gate — 18/18 browser tests, 40/40 API tests, reconnect/soak, axe, Gitleaks, dependency audit and local load smoke pass. Production-scale and manual screen-reader checks remain separate release gates.
- **Browser E2E:** 18/18 Playwright tests passed across Chromium and Firefox (nine each). Includes password recovery, registration/session lifecycle, chat, planner, mock analytics/social workflows, cross-user social-account isolation, Origin enforcement, responsive and keyboard checks, and axe scans across eight routes.
- **Responsive:** 360, 390, 768, 1024 and 1440 CSS px verified across workspace, chat, planner, accounts and analytics in both browser engines; no horizontal overflow observed.
- **API/realtime:** 40/40 API/database/provider/security tests and 22/22 Phase 10 verification gates passed after dependency updates; includes stale publishing-worker lease recovery.
- **Load smoke:** 400 HTTP requests at concurrency 10 against isolated PostgreSQL-backed liveness/readiness endpoints; zero failures, p95 17.1 ms and 26.3 ms respectively in the latest run.
- **Dependencies:** Initial production audit advisories for Drizzle ORM, `ws` and `@hono/node-server` were patched; final `pnpm audit --prod` reports no known vulnerabilities.
- **Security review:** Engineering review and full-history Gitleaks scan recorded in `docs/phase-12/security-review.md`; no leaks found in the working tree or 24 available commits. A GitHub Actions scan is configured for push/PR. No formal penetration test or independent security audit is claimed.
- **Accepted residual risks:** The verified Socket.IO soak is 30 reconnect cycles plus 30 seconds connected, not multi-hour or multi-node. Manual screen-reader review, production-scale/multi-node load, disaster recovery and formal penetration testing remain outside this phase. Process-local rate limiting and presence/typing require shared infrastructure before multi-replica deployment.

## Phase 13 — Deployment and handover

- **Status:** In progress — production frontend, API and Socket.IO are deployed on Vercel; Neon PostgreSQL is live and API readiness is verified. Clerk migration branch has READY web/API Preview deployments and branch-scoped Preview settings; deployed authenticated Preview E2E and final handover remain.
- **Verified:** Vercel production frontend/API domains; frontend `/` and `/login`; API `/health` and `/health/ready`; same-origin API proxy; Hono `/api/v1` rewrite; Socket.IO function route; Neon runtime role and migration setup; GitHub scheduled worker endpoint and shared-secret authentication (17 December run returned HTTP success with processed count 0, meaning no due jobs were available).
- **Database:** Neon PostgreSQL 17 in Singapore; 11 application tables and the migration journal verified; restricted runtime role tested; API `/health/ready` returns HTTP 200.
- **Compute:** Vercel Functions host HTTP and Socket.IO; GitHub Actions triggers the publishing endpoint. A separate Azure/container host is not required by the selected topology.
- **Pending:** Authenticated Preview browser E2E against `nexus_preview` (including Clerk session persistence, verified-email linking, REST and Socket.IO), final commit's refreshed Preview deployments, due-job publishing verification, durable backup/restore and Vercel rollback rehearsal, Production Clerk cutover planning, final evidence and technical/report handover.

## Phase 13 — Production Clerk cutover status (19 December 2026)

- **Status:** Clerk authentication is merged into `main` and deployed to Production. Additive Drizzle migration 0011 is applied and recorded in the migration journal. Both Vercel Production deployments are READY.
- **Production smoke:** Web `/` and `/login`, API `/health` and `/health/ready` all returned HTTP 200; database readiness reported `ok`. GitHub post-merge CI #46 and Secret Scan #107 passed.
- **Database:** Six existing Nexus users remain, six await Clerk identity linking, twelve legacy session rows remain, zero legacy password hashes are null, and zero password-reset tokens exist. Migration 0011 adds nullable unique `users.clerk_user_id` and relaxes the old password-hash NOT NULL constraint; it preserves all existing hashes and legacy auth tables.
- **Authentication email:** Clerk manages sign-up verification and password-reset email. No Nexus Resend sender or `RESEND_API_KEY`/`MAIL_FROM` is required for those flows.
- **Accepted risk:** The project owner waived a separately managed backup/restore workflow. No independent retained backup is claimed.
- **Verified:** The project owner confirmed that the Production Clerk login test succeeded on 19 December 2026. This is owner-reported login smoke evidence; it is not an automated Clerk E2E result.
- **Remaining:** Separately confirm verified-primary-email linking of the existing Nexus account, profile persistence, logout/session restoration, authenticated API access and Socket.IO. Capture demo evidence and complete the academic handover. The earlier 34/34 Production E2E was against legacy auth before cutover, not Clerk.
