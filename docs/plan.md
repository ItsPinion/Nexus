# Nexus — Phase-by-Phase Development Plan

**Plan version:** 1.0  
**Created:** 30 November 2026  
**Project context:** Internship project; final project report will be submitted to the academic department.  
**Current baseline (19 December 2026):** Phases 0 and 2–12 are verified within their recorded test boundaries. Phase 1 technical documentation and its CI validator are reconciled (153/153 design checks passed); external approvals and department report inputs remain pending. Phase 13 web/API/Neon is deployed; the Vercel Production-target app uses matching Clerk Development keys for a hosted demo, with HTTP and database smoke checks passing. Signed-in hosted browser verification and academic handover remain. See [hosted demo verification](../evidence/phase-13-hosted-demo-check-2026-12-19.md) and [Phase 1 CI evidence](../evidence/phase-1-ci-validation-2026-12-18.md).

This is the execution plan for the project. Follow phases in order unless a dependency clearly allows parallel work. Update the status, development log, test log, feature-status matrix, decision log, and evidence register as each phase progresses.

## How to use this plan

- Mark a task `[x]` only after the work exists and has been checked.
- Mark a phase **Complete** only when every exit criterion is satisfied.
- A successful type-check or build does not prove a feature works end-to-end.
- Record decisions before implementing changes that affect architecture, data, security, or scope.
- Capture dated evidence for report-worthy milestones. Redact credentials and personal data.
- If a phase is blocked by API approval, credentials, or department requirements, record the blocker and continue only with independent work.
- Do not report a planned feature as implemented or a test as passed without evidence.

## Phase overview

| Phase | Name                                            | Current status                                                                                                                                                      | Main output                                                             |
| ----- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 0     | Project foundation and documentation            | Complete — 20/20 automated checks passed                                                                                                                            | Reproducible monorepo and project record                                |
| 1     | Requirements and design finalization            | In progress — 153/153 design checks passed in CI on 18 Dec; formal approvals/report inputs pending                                                                  | Approved scope, acceptance criteria, architecture and data-flow designs |
| 2     | Development environment and database foundation | Complete — 20/20 verification gates and 19/19 automated tests passed                                                                                                | Working PostgreSQL environment, migrations and backend configuration    |
| 3     | Authentication and user management              | Complete — 20 verification gates and 30 automated tests passed                                                                                                      | Secure registration, login, sessions, profiles and Socket.IO identity   |
| 4     | Frontend application shell                      | Complete — 28/28 checks passed                                                                                                                                      | Navigable, consistent application interface                             |
| 5     | Core real-time chat                             | Complete — 31/31 API/database integration tests; isolated migration and builds passed                                                                               | Persistent one-to-one and group messaging                               |
| 6     | Chat collaboration and security                 | Complete — 13/13 gates and 31/31 automated tests passed                                                                                                             | Presence, typing, persisted receipts, unread state and security model   |
| 7     | Social provider integration foundation          | Complete — 13 gates, 34 tests passed (mock provider)                                                                                                                | Provider abstraction, mock provider and account connection foundation   |
| 8     | Social analytics dashboard                      | Complete — 23/23 gates, 34/34 tests passed                                                                                                                          | Normalized metrics, charts and analytics views                          |
| 9     | Content management and calendar                 | Complete — posts with optional external image URLs                                                                                                                  | Drafts, post records and calendar UI                                    |
| 10    | Scheduling and publishing workflow              | Complete — mock publishing queue verified                                                                                                                           | Reliable scheduled jobs and mock publishing flow                        |
| 11    | Integration consolidation                       | Complete — 8/8 browser tests passed across Chromium and Firefox; password recovery verified; mock-only provider scope recorded                                      | Cross-module verification, release-scope decision and evidence archive  |
| 12    | Integration testing and quality hardening       | Complete — 18/18 browser tests; 40 API tests; reconnect/soak, axe, Gitleaks and local load checks passed                                                            | Cross-module verification, security review and reliability evidence     |
| 13    | Deployment, handover and internship report      | In progress — Vercel web/API and Neon are live; Clerk Production domain/session restoration is blocked; authenticated Production journeys and final handover remain | Demonstrable release, technical handover and final department report    |

---

## Phase 0 — Project foundation and documentation

**Goal:** Establish a reproducible repository and a reliable record of project decisions and progress.

**Status:** Complete on 30 November 2026. The Phase 0 verification script passed 20 checks with 0 failures against a fresh GitHub clone at commit `79fff6e5dadcb7f3672457d3477ba85bf1639b88`.

**Baseline already present:**

- [x] Create the Nexus repository directory and initialize local Git.
- [x] Establish a pnpm workspace with web, API, database, and shared packages.
- [x] Scaffold React + TypeScript + Vite frontend.
- [x] Scaffold Hono API on Node.js.
- [x] Attach Socket.IO to the Node HTTP server.
- [x] Add PostgreSQL + Drizzle database package and an initial users schema.
- [x] Add Docker Compose definition for PostgreSQL 17.
- [x] Add Tailwind CSS integration.
- [x] Install workspace dependencies.
- [x] Pass baseline workspace TypeScript checks and frontend/API production builds.
- [x] Verify the Hono health endpoint and Socket.IO polling handshake.
- [x] Create the project documentation baseline under `docs/`.

**Still to close:**

- [x] Confirm the remote GitHub repository is synchronized with the local branch.
- [x] Confirm the local setup instructions work from a clean checkout.
- [x] Add a reproducible database startup and migration check to the setup guide.

**Exit criteria:** **Satisfied.** A clean GitHub checkout installed from the frozen lockfile, passed workspace checks and production builds, started an isolated PostgreSQL service, applied the committed Drizzle migration, verified the `users` table and migration metadata, served the Hono health endpoint, and completed the Socket.IO handshake. The test checkout remained clean.

**Report evidence:** The full output is archived at [phase-0-test-results.log](evidence/phase-0-test-results.log). The latest rerun reported **20 passed, 0 failed** against commit `79fff6e5dadcb7f3672457d3477ba85bf1639b88`. Repository structure, commit history, Node.js/pnpm versions, Docker/PostgreSQL health, migration output, frontend/API builds, health response, and Socket.IO handshake are recorded there.

## Phase 1 — Requirements and design finalization

**Goal:** Maintain a bounded, testable and formally reviewable specification for the Nexus release.

**Status (18 December 2026):** The reconciled Phase 1 design-artifact validator passed **153/153 checks** in GitHub Actions. The full CI run also passed database migrations, workspace type-checking, production builds, API/database integration tests and focused formatting checks; the separate GitHub Secret Scan passed. The evidence is recorded in [phase-1-ci-validation-2026-12-18.md](evidence/phase-1-ci-validation-2026-12-18.md). The technical documents now align with the implemented mock-only social scope, user/owner group governance, actual Drizzle schema, provider-managed encryption boundary, Node/browser support, bounded operational smoke criteria and proposed retention policy. Phase 1 remains **in progress** because formal project-head/department approval, the official report template/deadline, D-12 retention approval and verification of internship metadata against official records are still open.

**Design artifacts:** [Phase 1 index](phase-1/README.md), [acceptance criteria](phase-1/acceptance-criteria.md), [proposed scope](phase-1/proposed-scope.md), [roles and permissions](phase-1/roles-permissions.md), [ER model](phase-1/data-model.md), [architecture diagram](phase-1/architecture.mmd), [REST API contract](phase-1/api-contract.md), [Socket.IO contract](phase-1/socket-contract.md), [use cases](phase-1/use-cases.mmd), [risk register](phase-1/risk-register.md), and [open decisions](phase-1/open-decisions.md).

**Completed reconciliation work:**

- [x] Reconcile the documented social-provider scope with the implemented mock-only release; live OAuth, live analytics and live publishing are deferred.
- [x] Align the role/permission document with implemented user ownership, owner-managed groups and the absence of an admin console/global admin bypass.
- [x] Record D-12 as an explicit proposed retention boundary without representing it as approved policy.
- [x] Record the deployed provider-managed HTTPS/TLS and database at-rest encryption boundary; explicitly exclude E2EE claims.
- [x] Record the tested Node.js/browser matrix and responsive viewport coverage.
- [x] Record the Phase 12 health/readiness load-smoke threshold and explain that it is not a production SLO or capacity benchmark.

**External inputs and approvals still required:**

- [ ] Obtain the department's official internship report template, formatting rules, mandatory chapters and submission deadline.
- [ ] Confirm formal project/report title and verify internship organization, role, supervisor, reporting line and dates against official records.
- [ ] Obtain project-head/department approval of the MVP scope, mock-only social boundary, media policy, role/group governance and security claims.
- [ ] Obtain project-head/department approval of the D-12 data-retention/account-deletion boundary.
- [ ] Confirm whether Node.js 22+, Chromium and Firefox are sufficient for the required submission compatibility matrix.
- [ ] Confirm the local health/readiness smoke gate is sufficient as a regression check; do not infer production SLOs from it.

**Exit criteria:** The design artifacts and technical reconciliation are complete, but Phase 1 can be marked **Complete** only after the required stakeholder review/sign-off and department report inputs are received, D-12 is approved, official internship metadata is verified, and the Phase 1 validator passes again on the final reviewed documents.

**Report evidence:** [Phase 1 design test report](evidence/phase-1-design-test-results.log), acceptance matrix, role/permission matrix, ER diagram, REST/socket contracts, use-case flowchart, risk register, Phase 12 verification evidence and the Phase 13 deployment/security record.

## Phase 2 — Development environment and database foundation

**Goal:** Make the backend and data layer repeatable and safe to develop against.

**Status:** Complete on 1 December 2026. The isolated Phase 2 verification run reported **20 passed, 0 failed**; its nested Node test suite reported **19 passed, 0 failed**. The suite used a uniquely named temporary PostgreSQL Compose project and did not reuse the normal Nexus database.

**Tasks:**

- [x] Add API and DB environment-variable validation with field-specific, non-secret failure messages.
- [x] Keep app-specific environment examples and actual local secrets out of Git; actual local files use mode 600.
- [x] Configure PostgreSQL Compose credentials through the DB package environment file and publish the host port only on 127.0.0.1.
- [x] Verify the PostgreSQL container health check with a fresh isolated database.
- [x] Verify Drizzle Kit configuration and confirm the committed migration matches the current schema without generating duplicate migration files.
- [x] Apply the committed users migration to a fresh PostgreSQL database and verify the users table and migration metadata.
- [x] Define a safe Phase 2 seed strategy: do not insert demo users until Phase 3 establishes password hashing and account lifecycle rules.
- [x] Add PostgreSQL connection checks, pool shutdown, and graceful API shutdown handling.
- [x] Add request IDs, standard success/error envelopes, safe unexpected-error handling, and a reusable Zod JSON-body validation helper.
- [x] Keep /health as liveness and add /health/ready for PostgreSQL readiness with HTTP 503 on dependency failure.
- [x] Document local setup and add an explicitly guarded local database reset command.
- [x] Verify the running API connects to PostgreSQL, and retain the Socket.IO handshake on the shared HTTP server.

**Deliverables:** App-specific environment validation/examples, loopback-only Compose PostgreSQL service, verified Drizzle migration, intentionally empty Phase 2 seed command, database lifecycle API, HTTP error/validation conventions, liveness/readiness endpoints, guarded reset workflow, and repeatable Phase 2 tests.

**Exit criteria:** **Satisfied.** A fresh isolated environment starts a healthy PostgreSQL service, applies the committed migration without manual schema edits, runs the documented no-op seed strategy, and serves an API readiness response backed by a real PostgreSQL connection. API validation/error behavior, graceful shutdown, and Compose/reset safety are covered by automated checks.

**Report evidence:** Phase 2 verification log at docs/evidence/phase-2-test-results.log and the Phase 2 test script at scripts/test-phase-2.sh. The test harness removes only its unique temporary Compose resources; it does not reset the developer's normal database.

## Phase 3 — Authentication and user management

**Status:** Complete on 1 December 2026. The developer approved the bounded Phase 3 technical defaults and directed implementation to proceed while formal Phase 1 stakeholder approval remains pending. This is not represented as department/project-head sign-off.

**Goal:** Implement a secure identity foundation shared by the dashboard and chat.

**Implemented baseline:** Registration accepts display name, normalized email, and a 12–128-character password. Passwords use Argon2id (19,456 KiB, two iterations, parallelism one). Opaque 32-byte access/refresh tokens are stored as SHA-256 hashes. Access tokens expire after 15 minutes; refresh tokens expire after seven days and rotate on use. Refresh-token replay revokes the session family. Access tokens remain in frontend memory; refresh tokens use an HttpOnly, SameSite=Lax cookie. Cookie-backed routes and profile updates verify the exact configured Origin. The current in-memory rate limits are 10 failed logins per 15 minutes and five registration attempts per hour per client IP.

**Tasks:**

- [x] Finalize user, session, and token persistence schema; add the sessions migration with user foreign key and expiry/family indexes.
- [x] Implement registration with server-side validation and email normalization.
- [x] Hash passwords using Argon2id and verify credentials with generic failure responses.
- [x] Implement login and logout.
- [x] Implement access-token and refresh-session lifecycle, expiry, rotation, replay detection, and revocation.
- [x] Add authenticated route middleware and self-resource authorization for profile routes.
- [x] Implement profile read/update workflows; only displayName is editable.
- [x] Add rate limiting and safe authentication error responses.
- [x] Authenticate Socket.IO connections using the same database-backed access-token identity system.
- [x] Test invalid credentials, expired tokens, revoked sessions, replayed refresh tokens, role escalation, origin violations, rate limits, and unauthorized access.

**Deliverables:** Authentication API, profile API, session model/migration, registration/sign-in screens, protected workspace/profile view, Socket.IO authentication middleware, integration tests, and the Phase 3 design record.

**Exit criteria:** **Satisfied.** Users can register, sign in, restore a valid session, sign out/revoke a token family, and access only their own profile. Socket.IO rejects unauthenticated or invalid identities.

**Verification:** `ARCHIVE_PHASE3_RESULTS=1 corepack pnpm test:phase3` completed with **20 verification gates passed, 0 failed** and **30 automated tests passed, 0 failed**. The run applied migrations to a fresh isolated PostgreSQL database, ran API/database tests, checked workspace types/builds, exercised the running API and Socket.IO, and cleaned up its temporary resources.

**Report evidence:** `docs/evidence/phase-3-test-results.log`, `scripts/test-phase-3.sh`, `docs/phase-3/authentication-design.md`, and the additive `packages/db/drizzle/0001_tearful_warpath.sql` migration. No authentication screenshot has been captured yet; the evidence register keeps that screenshot item pending.

## Phase 4 — Frontend application shell

**Status:** Complete on 1 December 2026. The developer approved React Router v7, a React Context authentication provider, and reusable components built with the existing Tailwind CSS 4 setup.

**Goal:** Create the common interface and navigation used by both product modules.

**Implementation:** Added nested route boundaries for guest-only and authenticated pages; a responsive application shell; shared API request/error handling; memory-only access-token auth context; login, registration, profile, and logout flows; reusable accessible UI primitives; and overview, analytics, content-planner, and chat routes. The chat route was a placeholder in Phase 4 and was implemented in Phase 5. Analytics and planner remain explicit placeholders; no fake metrics or drafts are shown.

**Tasks:**

- [x] Establish routing and page/layout boundaries with React Router v7.
- [x] Build the global navigation/sidebar and responsive shell.
- [x] Define reusable buttons, forms, dialogs, tables, badges, empty states, and loading/error states.
- [x] Add authenticated and unauthenticated navigation states.
- [x] Define shared API-client and error-handling conventions.
- [x] Add accessible labels, keyboard focus behavior, skip navigation, and responsive layouts.
- [x] Add page placeholders for overview, analytics, content planner, and chat.
- [x] Connect the shell to real authentication state.

**Deliverables:** Responsive application shell, nested guest/authenticated routes, shared API client and auth context, profile screen, module placeholders, and Phase 4 verification script.

**Exit criteria:** **Satisfied for the application-shell scope.** Users can sign in and navigate the protected areas; authentication restoration has a loading state; forms expose API errors; and unfinished product areas clearly show empty/placeholder states.

**Verification:** ARCHIVE_PHASE4_RESULTS=1 corepack pnpm test:phase4 completed with **28 checks passed, 0 failed**. The suite type-checked all workspaces, built the web and API workspaces, checked route/auth/accessibility/responsive invariants, and served seven production SPA routes from Vite preview. The running API also returned HTTP 200 from /health and /health/ready. Test output is archived at docs/evidence/phase-4-test-results.log.

**Limitations and follow-up evidence:** No browser-driven end-to-end test or rendered screenshot was captured in this phase. The route-preview checks verify production fallback behavior, not the visual rendering or a live sign-in with a real account. Phase 3 API/session tests remain the evidence for backend authentication behavior. No user, session, or database record was created or changed during Phase 4 verification.

## Phase 5 — Core real-time chat

**Status:** Complete on 1 December 2026 under provisional developer working defaults. Formal project-head/department sign-off remains pending.

**Goal:** Deliver reliable persistent one-to-one and group messaging.

**Implementation:** Added three PostgreSQL/Drizzle chat tables and an additive migration. Direct pairs are normalized and protected by a partial unique index. Active membership has a partial unique index; message idempotency is enforced by a unique `(sender_id, client_message_id)` index. Added authenticated REST routes for listing/creating conversations, cursor-paginated history (50 default, 100 maximum), group membership changes and leaving. Added Socket.IO handshake and per-event session validation, membership checks, and message send with optional external image URL; the service locks the conversation and active member, writes the message in a PostgreSQL transaction, and only then acknowledges and fans out `message:new` to the active members' authenticated user rooms. Added a responsive chat UI with direct/group creation, history pagination, send, connection state and reconnect history loading.

**Working rules:** A direct conversation persists for one normalized participant pair. A group creator is the owner; only the owner manages members; members may leave; ownership must be transferred before the owner leaves or is removed. Messages are immutable, text-first and limited to 5,000 characters; one optional external HTTP(S) image URL is supported. There are no binary attachments/uploads, edits, deletes, presence, typing indicators, delivery/read receipts or unread counts in Phase 5. Message sends are Socket.IO-only; REST is used for conversation management and history. Each authenticated user is limited to 60 message-send attempts per minute per API process; this in-memory limit is a baseline, not a distributed production quota.

**Tasks:**

- [x] Add conversations, conversation-members and messages schema and additive migration.
- [x] Enforce active-member authorization on REST history, socket join validation and message sends.
- [x] Implement normalized direct-conversation creation and lookup.
- [x] Implement group creation, owner-only membership management, ownership transfer and member leave.
- [x] Persist messages transactionally before acknowledging or broadcasting.
- [x] Validate Socket.IO event payloads and return stable success/error acknowledgements.
- [x] Implement real-time message delivery to all authenticated sockets belonging to active members.
- [x] Implement deterministic cursor-based history pagination.
- [x] Reload persisted history after socket reconnect; Socket.IO is not treated as durable history.
- [x] Enforce idempotency with client-generated UUIDs and a database unique index.
- [x] Test REST and independent authenticated Socket.IO clients against isolated PostgreSQL.
- [x] Build a responsive chat UI and reconnect flow.

**Deliverables:** Direct/group REST APIs, PostgreSQL persistence, Socket.IO send/receive events, cursor history, group management, chat UI, isolated test harness and evidence log.

**Exit criteria:** **Satisfied for the Phase 5 scope.** The integration test verified two independent authorized clients exchange and persist messages; a non-member cannot read, join or send; retries with the same idempotency key do not duplicate messages; removed members lose access and do not receive subsequent fan-out; and older history is available through a cursor. Workspace type-check and production builds pass.

**Verification:** `ARCHIVE_PHASE5_RESULTS=1 corepack pnpm test:phase5` completed successfully on 1 December 2026. Drizzle reported no schema drift, all migrations applied to a temporary PostgreSQL database, **31 API/database tests passed with 0 failures**, all workspace TypeScript checks and production builds passed, live API liveness/readiness passed, and graceful shutdown succeeded. The test harness removed only its isolated Compose database, volume and network. Evidence: `docs/evidence/phase-5-test-results.log`.

**Limitations:** No browser-driven UI E2E test or rendered screenshot was captured; the UI is type-checked and production-built, while API/database/socket behavior has integration coverage. The 60/minute socket rate limit is in-memory and process-local. D-12 account/conversation/message retention policy remains pending; no message or conversation deletion API exists. Formal Phase 1 stakeholder approval is still pending.

## Phase 6 — Chat collaboration and security

**Status:** Complete on 1 December 2026 under provisional developer working defaults. Formal Phase 1 project-head/department sign-off and production deployment verification remain pending.

**Goal:** Complete the collaboration experience and accurately define the security guarantees.

**Implementation:** Added the `message_receipts` table with per-recipient uniqueness, delivered/read timestamps and unread indexes. Each newly persisted message creates one unread receipt for every other active member. Socket.IO now supports multi-device presence snapshots/transitions, expiring typing indicators, delivery acknowledgements, cursor-based read acknowledgements and unread-count updates. The chat UI displays presence, typing, receipt state, unread badges and live previews. The security model and deployment limitations are recorded in [Phase 6 security model](phase-6/security-model.md).

**Working semantics:** Presence means at least one authenticated socket is connected to this API process; it is visible to active conversation peers. Typing expires after 3.5 seconds and is ephemeral. Delivered means the recipient client acknowledged a message; read means the recipient advanced a cursor through that message. Unread count is derived from receipt rows where `read_at IS NULL`. Message edit/delete remains excluded; messages remain immutable text. In-app unread badges and live previews are included; persistent inbox/push/email notifications are not.

**Tasks:**

- [x] Implement online/offline presence with disconnect, reconnect and multiple-tab handling.
- [x] Implement typing indicators with per-user aggregation, rate limiting and 3.5-second expiry/cleanup.
- [x] Implement delivered/read receipt semantics and PostgreSQL persistence.
- [x] Implement derived unread counts, last-message previews and in-app unread badges.
- [x] Keep message edit/delete excluded; preserve immutable text messages with optional external image URLs in this phase.
- [x] Add lightweight in-app notification behavior for new messages and unread state; defer a separate notification inbox and external push/email.
- [x] Revalidate session identity and current conversation membership for collaboration events.
- [x] Document the recommended TLS/at-rest security boundary and the production controls that still require deployment verification.
- [x] Record that E2EE is not implemented or claimed; no custom cryptography was introduced.
- [x] Test multi-device presence transitions, typing expiry, persisted delivery/read receipts, unread reset, membership authorization and revoked sessions.

**Deliverables:** Presence, typing, receipt and unread workflows; responsive chat status UI; security model; additive receipt migration; expanded isolated integration harness and test evidence.

**Exit criteria:** **Satisfied for the Phase 6 implementation scope.** Independent authenticated socket clients verified presence with multiple tabs, typing start/stop/expiry, persisted delivered/read receipts, unread-count transitions, and rejection of unauthorized read behavior. Existing Phase 5 authorization, idempotency and message persistence checks remain green. Workspace type-checks, production builds, isolated migrations and live API readiness passed.

**Verification:** `ARCHIVE_PHASE6_RESULTS=1 corepack pnpm test:phase6` passed on 1 December 2026: **13 verification gates passed, 0 failed; 31 API/database tests passed, 0 failed**. The test ran against a uniquely named temporary PostgreSQL Compose project and removed only its own container, network and volume. Evidence: `docs/evidence/phase-6-test-results.log`.

**Limitations:** Presence/typing and rate limits are process-local; multi-node production requires a shared adapter/store. Message bodies are stored as plaintext in PostgreSQL; no app-layer encryption or E2EE is implemented. TLS/WSS, Secure cookie, HSTS, CSP, database/backup encryption at rest and key/restore processes have not been verified in a production deployment (D-11). Data retention/account deletion remains pending (D-12). No browser-driven UI E2E, screenshots, load test, penetration test or formal security audit is claimed.

**Report evidence:** [Phase 6 security model](phase-6/security-model.md), [Phase 6 test log](evidence/phase-6-test-results.log), and the new receipt migration.

## Phase 7 — Social provider integration foundation

**Status: Complete (mock-first implementation and automated verification).** Live provider authorization and access remain unverified and are explicitly deferred.

**Goal:** Create a platform-independent integration boundary without making development depend on immediate provider approval.

**Delivered:**

- [x] Social-account schema and ownership scoping.
- [x] Provider adapter interface for identity, normalized metrics and capabilities.
- [x] Deterministic mock provider with three sample identities and fixture metrics.
- [x] Authenticated account listing, connect/reconnect and disconnect routes.
- [x] Metrics fetch route scoped to the authenticated account owner.
- [x] Account management UI with connection/disconnection and metrics controls.
- [x] Capability display explicitly disables live publishing, token refresh and live API.
- [x] API validation and origin checks for state-changing endpoints.
- [x] Mock adapter test coverage.
- [x] Documentation of OAuth, storage, provider limitations and future live integration.

**Deliverables:** Provider abstraction, mock adapter, account-management workflow, integration notes and Phase 7 verification evidence.

**Exit criteria:** Dashboard code uses a stable internal provider interface and can be tested without live social API credentials. Provider-specific limitations are documented.

**Report evidence:** Provider-adapter and OAuth-flow notes, mock examples, account UI implementation and test log. Screenshot/browser evidence remains pending.

## Phase 8 — Social analytics dashboard

**Status: Complete on 1 December 2026.** Implemented an account-level mock analytics dashboard with normalized metric aggregation, comparison charts, and a fetch-all refresh workflow.

**Delivered:**

- [x] Account count and combined audience KPI.
- [x] Average engagement-rate KPI across accounts reporting it.
- [x] Reported content-count KPI (posts/videos).
- [x] Account-level audience comparison chart.
- [x] Account-level engagement comparison chart.
- [x] Account-level reported content comparison chart.
- [x] Per-account normalized metric detail view.
- [x] Fetch-all metric refresh action.
- [x] Loading, empty, error and responsive states.
- [x] Lazy-loaded analytics route.
- [x] Documentation of aggregation and data limitations.

**Limitations:** The dashboard uses deterministic mock snapshots only. It does not show trends, growth, predictions, historical comparisons, or live provider statistics.

**Verification:** ARCHIVE_PHASE8_RESULTS=1 corepack pnpm@10.0.0 test:phase8 reported **23 verification gates passed, 0 failed** and **34 API/database/provider fixture tests passed, 0 failed**. Fresh isolated PostgreSQL migration, workspace type checks and production builds, live API liveness/readiness and graceful shutdown were also verified.

**Evidence:** docs/evidence/phase-8-test-results.log and docs/phase-8/analytics-design.md.

## Phase 9 — Content management and calendar

**Goal:** Let users prepare and organize content before connecting live publishing.

**Tasks:**

- [x] Design posts, platform-specific post records, and draft status transitions.
- [x] Define the approved content format under the no-media-storage constraint.
- [x] Implement create, read, update, and delete operations for drafts.
- [x] Implement target-platform selection and platform-specific validation.
- [x] Implement post preview using the supported content fields.
- [x] Build calendar views and scheduled/draft status indicators.
- [x] Handle timezone display and conversion explicitly.
- [x] Test invalid content, missing permissions, and edit/cancel transitions.

**Deliverables:** Draft management APIs, content editor, calendar interface, and validation tests.

**Exit criteria:** A user can create and edit drafts, select eligible target platforms, and see the content represented correctly in the planner. **Met and verified** with the isolated API test suite and production build.

**Report evidence:** Post schema, state transition model, content-editor/calendar implementation and isolated draft workflow tests. Browser screenshots remain outstanding.

## Phase 10 — Scheduling and publishing workflow

**Goal:** Execute scheduled actions reliably and make their status observable.

**Tasks:**

- [x] Define scheduled-job state transitions and persistence.
- [x] Choose and document a PostgreSQL-backed job execution strategy.
- [x] Implement due-job discovery and safe worker locking.
- [x] Implement timezone-safe scheduling and daylight-saving edge-case handling where relevant.
- [x] Add retry policy, backoff, failure state, and manual retry/cancel.
- [x] Make publishing idempotent to avoid duplicate posts after retries.
- [x] Implement mock publishing and status updates first.
- [x] Add operational logs without exposing tokens or sensitive content.
- [x] Test delayed execution, repeated worker runs, failure/retry, and duplicate prevention.

**Deliverables:** Scheduler/worker, job state model, mock publisher, scheduling UI integration, and reliability tests.

**Exit criteria:** Met — PostgreSQL-backed jobs, locking, unique/idempotency protections, mock processing, exponential retries, terminal failure, manual retry and duplicate-run protection were integration-tested.

**Report evidence:** `docs/phase-10/scheduling-design.md`, `docs/evidence/phase-10-test-results.log`, and worker/retry/idempotency integration assertions. Browser screenshots remain outstanding.

## Phase 11 — Integration consolidation

**Goal:** Verify implemented Nexus modules together in real browsers, capture report-quality UI evidence, implement and verify password recovery, and record the social-provider release boundary.

**Status:** **Complete on 10 December 2026.** All Phase 11 exit criteria are met. Eight browser tests pass across Chromium and Firefox, password recovery is API/browser verified, screenshots and evidence are archived, provider-only security groundwork is scoped for a future provider phase, and the mock-only release decision is recorded.

**Tasks:**

- [x] Complete browser-driven registration, login, session restoration, profile update, logout and anonymous-route checks.
- [x] Complete direct and group chat browser journeys, including persisted messages, image-link messages, a second authenticated browser context and realtime read receipts.
- [x] Complete planner create/edit/delete and planned-date workflow in real browsers.
- [x] Verify mock social-account connection, metrics retrieval and analytics refresh in the browser.
- [x] Run the journeys in Chromium and Firefox against a fresh isolated PostgreSQL database; preserve the normal development database.
- [x] Capture sanitized desktop and 390x844 mobile screenshots for the workspace, chat, planner and analytics; assert no horizontal page overflow at the mobile viewport.
- [x] Add a repeatable Phase 11 Playwright runner, test plan and archived test log.
- [x] Correct the Overview page's stale placeholder labels and descriptions so they accurately represent implemented modules and mock-data limitations.
- [x] Audit the token-encryption and OAuth-state helpers, document the integration gaps, and add the nested security tests to the standard API test suite.
- [x] Implement password recovery with 30-minute, single-use, hashed reset tokens, generic account-enumeration-safe responses, per-IP/per-email rate limits and session revocation.
- [x] Add the forgot-password and reset-password screens; configure Resend delivery for production and a local-development reset-link path.
- [x] Verify the reset lifecycle with database-backed API integration tests; browser-screen coverage is included in the Playwright suite.
- [x] Record the release decision to retain mock social accounts, metrics and publishing; defer live provider APIs, OAuth and live publishing.
- [x] Bound the token-vault/OAuth-state helpers as reusable future-provider primitives; no provider-token persistence or OAuth lifecycle is required for this mock-only release.
- [x] Document Resend production email configuration as a deployment prerequisite; local reset-link delivery and full API/browser recovery journeys are verified.

**Deliverables:** Cross-browser E2E suite, isolated test runner, screenshots, browser verification log, corrected Overview copy, security audit, password recovery, and a recorded mock-only provider release decision.

**Verification:** The Phase 11 runner completed 8/8 browser tests: 4 Chromium and 4 Firefox, including password-recovery request and reset screens. The Chromium journeys also passed 390x844 mobile viewport checks with no horizontal overflow across all four primary UI areas. The Phase 10 isolated harness passed 22 gates and 39 API/database/provider/security tests, including password reset enumeration safety, hashed token storage, single-use redemption, session revocation and new-password login. Fresh migrations, workspace type-check/build, API readiness and cleanup passed.

**Exit criteria:** **Satisfied on 10 December 2026.** Eight browser tests pass across Chromium and Firefox; password recovery API integration and browser screens are verified; screenshots and evidence logs are archived; security primitives are explicitly bounded as future-provider groundwork; and this release's mock-only social-provider scope is recorded. Production Resend credentials/sender verification are documented as deployment configuration prerequisites, not as a Phase 11 implementation task. No live social capabilities are claimed.

**Report evidence:** docs/phase-11/e2e-test-plan.md, docs/phase-11/security-integration-audit.md, docs/evidence/phase-11-e2e-results.log, docs/evidence/phase-10-test-results.log, docs/evidence/screenshots/, and docs/phase-11/live-integration-readiness.md.

## Phase 12 — Integration testing and quality hardening

**Goal:** Validate the application across browser engines and responsive breakpoints, review security and authorization boundaries, and establish a repeatable reliability baseline before deployment.

**Status:** Complete for the defined local integration/quality gate — 10 December 2026. Cross-browser E2E, responsive, authorization, 30-cycle Socket.IO reconnect plus 30-second connection soak, axe accessibility scans, dependency audit, full-history Gitleaks scan, worker recovery and bounded local load smoke all pass. Production-scale/multi-node capacity, manual screen-reader evaluation, formal penetration testing and production deployment controls are explicitly carried as separate Phase 13/release risks; they are not represented as completed here.

**Tasks:**

- [x] Reuse and extend unit/integration coverage for validation, authentication, business logic, metric calculations, chat authorization, content transitions and publishing state/retry transitions.
- [x] Run API/database integration tests against fresh isolated PostgreSQL migrations; 40 tests pass, including database readiness, auth/session lifecycle, provider fixtures, chat, publishing retries and interrupted-worker recovery.
- [x] Verify Socket.IO authentication, membership authorization, delivery/read receipts, multi-device behavior and reconnect/session-revocation behavior through the API integration suite.
- [x] Extend browser E2E for registration, password recovery, chat, planner/drafts, analytics and mock social-account workflows across Chromium and Firefox.
- [x] Add browser-level cross-user authorization checks for social-account listing, metrics access, disconnect, untrusted Origin mutations and anonymous route protection.
- [x] Test responsive layout at 360, 390, 768, 1024 and 1440 CSS pixels across workspace, chat, planner, accounts and analytics in Chromium and Firefox; no horizontal document overflow was observed.
- [x] Review dependency advisories and update affected packages. The final production dependency audit reports no known vulnerabilities.
- [x] Review authentication/authorization, validation, Origin checks, generic error handling, token lifecycle, secret examples and application logging; findings and residual risks are documented in `docs/phase-12/security-review.md`.
- [x] Define a repeatable load-smoke workload and threshold; run 400 liveness/readiness requests at concurrency 10 against an isolated PostgreSQL-backed API with zero failures and p95 below the 1,000 ms per-endpoint threshold in this local run.
- [x] Exercise 30 authenticated Socket.IO disconnect/reconnect cycles, followed by a 30-second connected-session soak with periodic authorized conversation checks.
- [x] Verify stale publishing-job lease recovery after an interrupted worker/process restart.
- [x] Add Playwright keyboard-navigation checks and axe scans for authenticated workspace, chat, planner, accounts, analytics, profile settings, login and password recovery; no serious/critical axe violations remain in either browser. Manual screen-reader evaluation remains a human release check.
- [x] Fix the E2E harness rate-limit interference by restarting only the isolated test API between spec files; production rate limits remain unchanged.
- [x] Run Gitleaks against the working tree and all 24 available Git commits; no leaks found. Add a GitHub Actions secret-scan workflow for future pushes and pull requests.
- [x] Document residual limitations and avoid claiming production-scale capacity, a formal penetration test or security certification.

**Deliverables:** Expanded cross-browser suite, responsive matrix, isolated load-smoke runner, dependency audit result, security review, test evidence and known-limitations register.

**Current verification:** `corepack pnpm test:phase10` passed 22/22 gates and 40/40 API/database/provider/security tests. The chat integration test now performs 30 reconnect cycles and a 30-second authenticated connection soak. `corepack pnpm test:phase12` passed 7/7 load-runner gates and 400 HTTP requests with zero failures; latest p95 was 17.1 ms for `/health` and 26.3 ms for `/health/ready` (both below the 1,000 ms threshold). Playwright passed 18/18 tests (nine Chromium, nine Firefox), including axe scans on eight routes and responsive checks at five widths across five authenticated routes. `pnpm audit --prod` reports no known vulnerabilities. Gitleaks reports no leaks across the working tree and 24 available commits. Workspace type-check, production build and formatting checks pass.

**Exit criteria:** Satisfied for the defined local integration/quality gate. Critical user journeys pass across Chromium and Firefox; resource isolation is verified; production dependency audit is clean; Gitleaks is clean; axe reports no serious/critical violations on the scanned routes; reconnect/soak and bounded load results are recorded; and remaining risks are explicitly documented. This does not certify production-scale capacity, multi-node behavior, manual screen-reader usability, formal penetration testing or deployment security. Those remain separate release gates.

**Report evidence:** `docs/evidence/phase-12-e2e-results.log`, `docs/evidence/phase-12-load-results.log`, `docs/evidence/phase-12-dependency-audit.log`, `docs/phase-12/test-matrix.md`, `docs/phase-12/security-review.md`, `docs/phase-11/security-integration-audit.md`, and `docs/evidence/screenshots/`.

## Phase 13 — Deployment, handover and internship report

**Goal:** Deploy the application, verify its production behavior, organize the technical handover, and prepare an accurate academic submission.

**Status (20 December 2026): Complete for the v1.0.0 release scope.** The web/API projects are deployed on Vercel, Neon readiness passes, migration 0011 is applied, the same-origin API proxy works, and the scheduled mock worker has been exercised. Both hosted projects use the same Clerk Development instance and the web/API deployments are READY. GitHub CI and Secret Scan passed on the consolidated main baseline. The user-approved v1.0.0 scope is a hosted MVP/demo; Clerk Production cutover, signed-in hosted browser acceptance, live social-provider integrations and separately managed backup service are explicitly deferred rather than treated as release blockers. See [hosted demo verification](../evidence/phase-13-hosted-demo-check-2026-12-19.md), [current status](phase-13/current-production-status-2026-12-19.md), [deployment architecture](phase-13/deployment-architecture.md), [operations runbook](phase-13/operations-runbook.md), and [v1.0.0 release record](../release-v1.0.0.md).

**Completed work:**

- [x] Select Neon PostgreSQL with Drizzle ORM for hosted persistence.
- [x] Select Vercel Functions for web, Hono API and Socket.IO; GitHub Actions triggers the scheduled publishing endpoint.
- [x] Deploy the Vite web project and Hono API project with their Production aliases.
- [x] Configure web-origin `/api/*` rewrites and direct API Socket.IO routing.
- [x] Configure Neon pooled runtime and direct Socket.IO/migration endpoints using separate roles.
- [x] Apply all 11 committed Drizzle migrations, including migration 0011 for Clerk identity mapping.
- [x] Verify Production web routes, API liveness/readiness and same-origin unauthenticated profile routing.
- [x] Verify the publishing worker endpoint secret and a controlled mock due-job execution with a persisted attempt.
- [x] Merge Clerk migration PR #1 and Phase 1/Phase 13 documentation PRs #2 and #3 into `main`.
- [x] Run the isolated PostgreSQL 17 API integration suite: 43/43 passed.
- [x] Keep legacy user rows, password hashes, session rows and reset-token table during the Clerk migration.
- [x] Record the owner decision to waive a separately managed backup/restore workflow as an accepted operational risk.

**Deferred beyond v1.0.0 (not release blockers):**

- [x] Align the hosted Vercel web/API configuration to the same Clerk Development instance; redeploy both projects and verify web bundle key type/host, web routes, API liveness/readiness, Neon connectivity and unauthenticated route guards.
- [deferred] Run the signed-in hosted demo browser journey: Clerk Development sign-in, verified-primary-email link, profile update/reload, session restoration/logout, authenticated REST and Socket.IO/chat.
- [deferred] For a later real Clerk Production release, obtain an owner-controlled domain and configure Clerk DNS; use matching live keys only after that domain is available.
- [deferred] Capture additional browser walkthrough evidence if the demo is extended.
- [deferred] Obtain the official department internship report template, formatting rules and submission deadline.
- [deferred] Complete and proofread the academic report against repository evidence and approved internship records.
- [deferred] Record remaining Phase 1 project-head/department approvals when the required stakeholders provide them.

**Accepted boundaries and risks:**

- The project owner waived a separately managed backup/restore workflow; no independent retained backup is claimed.
- Neon point-in-time history on the current plan is not a complete disaster-recovery guarantee.
- Presence, typing and initial rate-limiting state are process-local; multi-instance shared coordination is not claimed.
- Social-provider accounts, metrics and publishing are mock-only; no live OAuth or real social-network publishing is claimed.
- Synthetic Production test identities remain untouched. Cleanup requires separate explicit approval.

**Deliverables:** Deployed application, reviewed production configuration, operations runbook, current release-status report, evidence register, source-code handover and final academic report.

**v1.0.0 exit criteria:** Satisfied for the user-approved hosted MVP/demo scope: both Vercel projects are READY, Neon readiness and HTTP routing pass, automated CI/secret scan pass, the operations and release documentation is complete, and accepted limitations are recorded. The deferred items above are not represented as completed; they are intentionally outside this release. Academic submission remains a separate department-dependent deliverable.
---

## Cross-phase engineering rules

### Architecture constraints

- Hono remains the HTTP framework; do not replace it with Express.
- PostgreSQL remains the single application database; do not add MongoDB without a documented architecture decision.
- Socket.IO remains the realtime transport.
- No dedicated media/object-storage service is to be introduced.
- Keep the initial architecture as a modular monolith unless evidence justifies a change.
- Validate input at API boundaries and enforce authorization on the server.
- Keep provider-specific logic behind adapters.
- Do not invent cryptographic protocols or claim E2EE without a reviewed implementation.

### Documentation updates required at each milestone

| Record                    | Update when                                                                    |
| ------------------------- | ------------------------------------------------------------------------------ |
| `docs/development-log.md` | A meaningful implementation milestone or problem resolution occurs             |
| `docs/test-log.md`        | A test/check is run and its outcome is known                                   |
| `docs/feature-status.md`  | A feature changes between planned, implemented, verified, blocked, or excluded |
| `docs/decision-log.md`    | A technical/product decision is made or revisited                              |
| `docs/evidence/README.md` | A screenshot, diagram, test artifact, or demo is captured                      |
| `docs/requirements.md`    | Scope or acceptance criteria change                                            |
| This plan                 | A phase/task is completed, reordered, or blocked                               |

## Current project status — 20 December 2026

Nexus v1.0.0 is released for the accepted MVP/demo scope. Phases 0 and 2–12 are complete within their recorded local/integration test boundaries. Phase 1 design-artifact validation is complete; external project-head/department approvals and academic report requirements remain separate academic dependencies. Phase 13 deployment/handover is complete for v1.0.0: Vercel web/API deployments are READY, Neon readiness passes, CI and Secret Scan pass, and the operations/release documents describe the hosted-demo environment. The hosted Clerk Development configuration, lack of live social-provider integrations and other accepted boundaries are recorded in the release notes.

All relevant application and documentation changes are consolidated on main; no feature branch is required for this release. See [the v1.0.0 release record](../release-v1.0.0.md), [deployment status](phase-13/current-production-status-2026-12-19.md), and [hosted demo verification](../evidence/phase-13-hosted-demo-check-2026-12-19.md).

There are no remaining blockers within the declared v1.0.0 scope. Any later Clerk Production rollout, live provider integration or expanded operational service must be treated as a separately scoped follow-up, not retroactively implied by this release.
