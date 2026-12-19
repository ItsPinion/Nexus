# Development Log

This is the chronological engineering record. Add entries as work happens; do not backdate discoveries or combine unverified work with completed work.

## 2026-11-30 — Project foundation and documentation baseline

**Context:** Nexus is being developed as an internship project, and a project report must later be submitted to the academic department.

**Foundation present in the repository:**

- pnpm workspace with apps/web, apps/api, packages/db, and packages/shared.
- React + TypeScript + Vite frontend with a basic landing/workspace placeholder.
- Hono API with CORS/logger middleware and a GET /health endpoint.
- Socket.IO server attached to the Node HTTP server.
- PostgreSQL + Drizzle package with an initial users schema.
- Docker Compose definition for PostgreSQL 17.
- Tailwind CSS Vite plugin and styles integration.
- No media/object-storage service.

**Verification recorded:** workspace type-checks and frontend/API production builds passed; API health endpoint and Socket.IO polling handshake responded successfully. Details are in the test log.

**Repository state observed:** local path ~/Documents/Github/Nexus; branch main; remote origin points to https://github.com/ItsPinion/Nexus.git; working tree was clean at inspection. The repository history showed commit be4c955 (first commit) at that inspection.

**Documentation work:** created this project record, requirements baseline, architecture notes, decision log, report outline, evidence register, and weekly progress template.

**Not yet implemented:** application authentication, social OAuth/provider adapters, live analytics ingestion, post drafting/publishing, scheduler/worker, chat persistence and product workflows, online presence, read receipts, E2EE, automated feature tests, and deployment.

## Entry template

For each later entry, record:

- Date and milestone.
- Objective and reason.
- Files/modules changed.
- Implementation details and important alternatives considered.
- Commands run and their exact outcomes.
- Screenshots/diagrams/commit references.
- Known defects, limitations, and next steps.

## 2026-11-30 — Phase-by-phase execution plan created

Created `docs/plan.md` with 14 phases (Phase 0 through Phase 13), including current foundation status, tasks, dependencies, deliverables, exit criteria, and report-evidence checkpoints. Added cross-phase architecture constraints and rules for updating the project records. The plan distinguishes the existing scaffold from planned product features and marks live social integrations as dependent on verified provider access.

## 2026-11-30 — Phase 0 completed and clean-checkout verification passed

**Milestone:** Phase 0 — Project foundation and documentation.

**Implementation completed:**

- Restored and committed the root `pnpm-workspace.yaml` and consolidated the workspace into one root `pnpm-lock.yaml`.
- Updated root package scripts to invoke pnpm consistently through Corepack.
- Added explicit dotenv loading for the Hono API entry point and Drizzle Kit configuration.
- Added app/database environment examples and setup instructions.
- Added a PostgreSQL 17 Drizzle migration for the initial users table.
- Made the PostgreSQL host port configurable through `POSTGRES_HOST_PORT`.
- Added the repeatable `scripts/test-phase-0.sh` verification script and `pnpm test:phase0` command.
- Updated README instructions for a clean checkout, database setup, and migration workflow.

**Verification:** Ran `corepack pnpm test:phase0` against a fresh clone of the GitHub `main` branch. The script reported **20 passed, 0 failed**. It verified toolchain availability, GitHub synchronization, clean clone, frozen-lockfile install, all workspace TypeScript checks, frontend/API production builds, required docs, Docker Compose configuration, isolated PostgreSQL health, Drizzle migration generation/application, users and migration metadata tables, Hono health endpoint, Socket.IO polling handshake, and clean test checkout.

**Evidence:** `docs/evidence/phase-0-test-results.log`; detailed test cases in `docs/test-log.md`.

**Tested commit:** `0c59857cf7484de521a956d853f3683fa5483d07`.

**Cleanup:** The isolated test PostgreSQL container, volume, and network were removed by the test script. The normal local `nexus-db-1` development container was left running and remained healthy.

**Phase outcome:** Phase 0 exit criteria satisfied. Phase 1 is the next planned phase. Product features such as authentication, persistent chat, live social integrations, analytics, and scheduling remain unimplemented.

## 2026-11-30 — Phase 0 test harness made repeatable with tracked evidence

A rerun after committing the evidence log exposed a harness issue: the script wrote output directly into the tracked evidence file before checking whether the source working tree was clean. That caused a self-induced preflight failure (3 checks passed before the clean-tree check failed). The script now writes to a temporary run log and copies it into the evidence register only when `ARCHIVE_PHASE0_RESULTS=1` is set, after verification and cleanup. The README now documents the archive option. This preserves the source-cleanliness check for repeated runs.

## 2026-11-30 — Final Phase 0 rerun passed on published baseline

After correcting the test harness so its normal output uses a temporary log (and only archives to the tracked evidence file when requested), reran `ARCHIVE_PHASE0_RESULTS=1 corepack pnpm test:phase0` from the synchronized local checkout. The script cloned GitHub main at `2faa7cb7b3199473ac7708761e1e743fd27bd839`, then reported **20 passed, 0 failed**. The resulting log is archived at `docs/evidence/phase-0-test-results.log`. The isolated test database, volume, network, and API process were cleaned up. The existing local development PostgreSQL container remained healthy.

## 2026-11-30 — Phase 0 reverified and Phase 1 design baseline prepared

**Phase 0 rerun:** Executed `ARCHIVE_PHASE0_RESULTS=1 corepack pnpm test:phase0` against the synchronized GitHub commit `79fff6e5dadcb7f3672457d3477ba85bf1639b88`. The fresh-clone suite again reported **20 passed, 0 failed**. It reinstalled from the frozen lockfile, type-checked all workspaces, built frontend/API, applied the initial Drizzle migration in an isolated PostgreSQL service, verified the users/migration tables, and checked Hono health plus Socket.IO polling handshake. Test resources were removed; the existing local PostgreSQL development service remained available.

**Phase 1 artifacts created:** Added `docs/phase-1/` with a proposed priority/scope baseline, acceptance scenarios for FR-01 through FR-14, criteria for NFR-01 through NFR-08, role/permission matrix, REST API contract, Socket.IO event contract, conceptual 12-entity ER diagram, architecture diagram, use-case diagram, risk register and open-decision register. Added numbered NFR entries to the master requirements and linked the design package from the project documentation.

**Automation:** Added `scripts/test-phase-1.sh` and `corepack pnpm test:phase1`. The validator checks the completeness and cross-references of the design artifacts. It does not exercise application features.

**Verification:** Ran `ARCHIVE_PHASE1_RESULTS=1 corepack pnpm test:phase1` against commit `2996e77e7d2b61e828343a47745bad2130e9bfd3`. Result: **146 passed, 0 failed**. Evidence is archived at `docs/evidence/phase-1-design-test-results.log`.

**Phase outcome:** Phase 0 remains complete. Phase 1 remains in progress because the official project title/internship metadata/department report requirements and the MVP, media, social-provider and encryption decisions have not yet been approved. Authentication, messaging, analytics, content management and publishing are still not implemented.

## 2026-12-01 — Internship details and Phase 1 working decisions recorded

**Report title:** Selected the working title “Nexus: Design and Development of a Unified Social Media Management and Real-Time Team Collaboration Web Application”. Department-mandated title wording, if any, remains to be checked.

**Internship details supplied:** Recorded Codec Technologies, Dr. Anurag Shrivastava as the named supervisor/contact, Web Developer Intern, Pan India / Hybrid, 01 July 2026 to 01 September 2026, and reporting to assigned Project Head(s). Formal labels and spellings must be checked against the official internship communication before the final report. Added a recommended engineering internship report structure; the department template and deadline are still unknown.

**Working product decisions:**

- Recommended P0: authentication, application shell, persistent direct/group chat and core realtime behavior.
- Recommended P1: mock social-account foundation, fixture-based analytics, text drafts with optional external image URLs and mock scheduling/publishing.
- Live platform selection and real API integration deferred until account eligibility, developer permissions and test access are known.
- Text content with optional external image URLs selected; no binary uploads or dedicated media storage.
- Recommended MVP security baseline: TLS in transit plus deployment-managed encryption at rest. E2EE is excluded from the MVP; this is not a claim that the application already implements either control.

**Files updated:** project charter, internship report preparation, Phase 1 scope, open decisions, acceptance criteria, requirements, decision log, plan, feature status and Phase 1 validator.

**Verification:** Committed the design update as `669a003b1bca10d57d769bb14c40c708e053c744`. Ran `ARCHIVE_PHASE1_RESULTS=1 corepack pnpm test:phase1`; result **152 passed, 0 failed**. The test is a design/document validator only, not a runtime feature test. Evidence is stored in `docs/evidence/phase-1-design-test-results.log`.

**Phase outcome:** Phase 1 remains in progress pending department format/deadline, project-head/department review, live-provider selection/access, production at-rest encryption verification and remaining role/data-governance decisions.

## 2026-12-01 — Phase 2 development environment and database foundation completed

**Milestone:** Phase 2 — Development environment and database foundation.

**Implementation completed:**

- Added API and DB environment validation with field-specific diagnostics that do not echo supplied credential values.
- Added/updated app-specific environment examples. Prepared local environment files with mode 600; actual env files remain ignored by Git.
- Moved PostgreSQL Compose runtime settings to the DB package environment file and bound the published database port to loopback (127.0.0.1).
- Kept the existing committed users migration; verified Drizzle generates no schema drift and applied the migration to a fresh isolated PostgreSQL database.
- Added an intentionally empty Phase 2 seed command. Demo accounts are deferred until Phase 3 defines password hashing and account lifecycle.
- Added a managed postgres.js/Drizzle database client with a ping check and explicit close operation.
- Added request-ID middleware, shared response-envelope schemas, structured 400/404/500 errors, generic unexpected-error handling, and a reusable Zod JSON validation helper.
- Preserved /health as process liveness and added /health/ready backed by an actual database connection.
- Added graceful SIGINT/SIGTERM shutdown for Socket.IO, the HTTP server, and the database pool.
- Added a destructive reset command that requires the exact DELETE_LOCAL_NEXUS_DATA token and refuses production markers.
- Updated the Phase 0 clean-checkout harness to prepare protected env files before Compose validation.

**Verification:** ARCHIVE_PHASE2_RESULTS=1 corepack pnpm test:phase2 completed successfully. The Phase 2 harness reported **20 passed, 0 failed**, including a fresh PostgreSQL Compose service, Drizzle schema-drift check, first migration application, schema/migration metadata verification, empty seed verification, reset-guard checks, API/database automated tests (**19 passed, 0 failed**), workspace type-check, workspace builds, live API liveness/readiness requests, Socket.IO polling handshake, and graceful SIGTERM shutdown. The temporary Compose container, volume and network were removed by the harness.

**Safety boundary:** The Phase 2 test suite uses its own randomly named Compose project and database volume. It does not drop or reset the named developer database volume. No product features such as registration, login, messaging, analytics, social publishing or scheduling were added.

**Local development service follow-up:** The pre-existing `nexus-db-1` container was found stopped. Recreated it with the approved Compose environment/loopback configuration using its existing named volume `nexus_nexus_pgdata` (the volume was not removed or reset). Docker reported the container healthy with the host port bound to `127.0.0.1:5432`. The existing API then returned successful `/health` and `/health/ready` responses; readiness confirmed a live PostgreSQL connection.

## 2026-12-01 — Phase 3 authentication and user management completed

**Milestone:** Phase 3 — Authentication and user management.

**Implementation completed:**

- Added the additive PostgreSQL `sessions` table with token-family ownership, unique access/refresh token hashes, access/refresh expiries, rotation/revocation timestamps, user foreign key with cascade deletion, and supporting indexes. Existing users data/schema was not rewritten.
- Added Argon2id password hashing using 19,456 KiB memory, two iterations and parallelism one. Registration validates display names, normalizes email, applies the accepted 12–128-character password bounds, and always creates the `user` role.
- Added opaque 32-byte access/refresh tokens; only SHA-256 hashes are persisted. Access tokens expire after 15 minutes and refresh tokens after seven days. Refresh rotates token generations; replay of an old refresh token revokes its entire family.
- Added login/logout/refresh cookie lifecycle, HttpOnly and SameSite=Lax flags, production Secure flag, cookie path restriction, exact Origin checks, generic credential errors, and the approved in-memory per-IP rate limits.
- Added bearer-authenticated `GET/PATCH /api/v1/users/me`. Profile updates are self-scoped and permit only `displayName`; email and role are not editable.
- Added Socket.IO handshake authentication using the same database-backed access-token verifier used by Hono route middleware.
- Replaced the placeholder frontend with registration/sign-in forms and a protected profile/workspace view. Access tokens are held in React state only; the refresh token is never exposed to JavaScript.
- Added the Phase 3 isolated verification harness, integration tests, a technical design record, and ADR-015. The seed command remains intentionally empty; no shared/default account is inserted.

**Developer approval boundary:** The user directed Phase 3 to proceed using the approved working defaults while formal Phase 1 project-head/department sign-off remained pending. This entry does not claim external stakeholder approval.

**Verification:** Ran `ARCHIVE_PHASE3_RESULTS=1 corepack pnpm test:phase3`. The isolated harness reported **20 verification gates passed, 0 failed**; the nested Node test suite reported **30 passed, 0 failed**. It migrated a fresh PostgreSQL database, exercised registration/login/profile/token lifecycle/rate-limiting/Socket.IO, type-checked all workspaces, built web and API, checked live liveness/readiness, verified graceful shutdown, and removed only its temporary Compose resources. Detailed evidence: `docs/evidence/phase-3-test-results.log`.

**Local database follow-up:** After the isolated suite passed, applied the additive Phase 3 migration to the existing healthy local Nexus database with `corepack pnpm db:migrate`. Verified the migration metadata count is two, `public.sessions` exists, and both `public.users` and `public.sessions` contain zero rows. The existing `nexus_nexus_pgdata` volume was retained; no reset, truncation, or volume recreation was performed. The API/web development processes were not running on their usual ports at the time of the initial database check. Subsequently started both with `corepack pnpm dev`; Vite served the frontend on port 5173, and the API served liveness and database-backed readiness successfully on port 3000.

**Known limitations:** The rate limiter is process-local and not distributed. Email verification, password reset, email change, account deletion/deactivation, admin management, chat persistence/events, production deployment, browser screenshot capture and independent security review are not included in Phase 3.

**Next phase:** Phase 4 — Frontend application shell. Keep Phase 1 formal approvals and unresolved requirements visible.

## 2026-12-01 — Phase 4 frontend application shell completed

**Milestone:** Phase 4 — Frontend application shell.

**Implementation completed:**

- Added React Router v7 nested route boundaries for login/registration and the authenticated workspace.
- Added a responsive application shell with a desktop sidebar, compact mobile navigation, user/profile access, sign-out action, and skip-to-content link.
- Extracted a shared API client with JSON-envelope parsing, bearer authorization, cookie credentials, and normalized API/network errors.
- Centralized user/session state in a React Context provider. The access token remains in React memory; the browser does not persist it in local or session storage.
- Deduplicated concurrent refresh restoration requests to prevent Strict Mode development remounts from submitting the same rotating refresh token twice.
- Preserved registration/login/profile update/logout workflows and made logout UI distinguish confirmed server revocation from a local-only sign-out when the API cannot be reached.
- Added reusable buttons, fields, alerts, badges, panels, empty/loading states, semantic data tables, and a native modal dialog primitive.
- Added overview, analytics, content planner, chat, and profile routes. Analytics, planner, and chat intentionally show truthful placeholders; no fake social metrics, drafts, or conversations were seeded.
- Reworked responsive styling, visible keyboard focus, reduced-motion support, and the mobile/tablet layouts. Added ADR-016.

**Verification:** ARCHIVE_PHASE4_RESULTS=1 corepack pnpm test:phase4 reported **28 checks passed, 0 failed**. This included workspace TypeScript checks, workspace production builds, route/auth/accessibility/responsive invariant checks, and Vite production-preview responses for /, /login, /register, /analytics, /planner, /chat, and /settings/profile. The live API returned HTTP 200 from /health and /health/ready. git diff --check passed before formatting; modified source files were then formatted with Prettier.

**Data safety:** Phase 4 did not run migrations, reset containers/volumes, or insert/update/delete users or sessions. The normal local database and existing development services were left intact.

**Limitations:** No automated browser-driven visual/E2E flow or screenshot capture was available in this verification pass. The preview checks verify SPA fallback responses and production build output; they do not replace browser interaction tests. Analytics, draft workflows, and messaging remain planned for later phases.

**Next phase:** Phase 5 — Core real-time chat. Phase 1 formal stakeholder sign-off and unresolved product/data-governance decisions remain open.

## 2026-12-01 — Phase 5 persistent direct and group chat completed

**Milestone:** Phase 5 — Core real-time chat.

**Implementation completed:**

- Added additive Drizzle/PostgreSQL schema and migration for `conversations`, `conversation_members` and `messages`, including normalized direct-pair uniqueness, active-membership uniqueness, sender/client-message idempotency, history indexes and foreign keys. Existing users and sessions schema/data were not rewritten.
- Added authenticated Hono routes to list/create direct/group conversations, page through persisted messages, manage group members and leave groups. Inaccessible conversations are hidden from non-members.
- Added Socket.IO connection and per-event session validation, conversation authorization and message send with optional external image URL. The service locks the conversation and active membership, writes the message and updates the conversation timestamp transactionally, and acknowledges only after commit. New messages fan out to the authenticated user rooms of currently active participants.
- Added a per-user in-memory message-send limit of 60 attempts per minute per API process; 5,000-character message maximum; sender/client UUID idempotency; and safe acknowledgement errors.
- Added a responsive chat screen with direct/group creation, conversation list, history pagination, socket connection state, send composer and reconnect history reload. Existing Profile settings supply participant account UUIDs.
- Recorded ADR-017 and updated the API/socket/data-model contracts, open-decision register, feature-status matrix and phase plan.

**Working policy:** Direct conversations are unique and persistent per user pair. Group creators are owners; only owners manage membership; ordinary members may leave; ownership is transferred before owner departure. Message edits/deletes, media, presence, typing, delivered/read receipts and unread counts are outside Phase 5. Data retention/account deletion remains pending under D-12. These are provisional developer working defaults, not formal department/project-head approval.

**Verification:** `ARCHIVE_PHASE5_RESULTS=1 corepack pnpm test:phase5` passed on 1 December 2026. The isolated harness reported **13 verification gates passed, 0 failed** and the nested Node test suite reported **31 passed, 0 failed**. It migrated a fresh PostgreSQL instance, tested direct-pair deduplication, group governance, non-member access denial, two independent authenticated Socket.IO clients, persist-before-ack delivery, idempotent retries, conflict rejection, cursor pagination, membership removal, owner transfer and leave behavior. Workspace TypeScript checks and production builds passed; live API liveness/readiness and graceful shutdown passed. Only the temporary test Compose resources were removed.

**Known limitations:** The chat UI was type-checked and production-built but not exercised through a browser automation framework; rendered screenshots remain pending. The socket rate limiter is process-local, not distributed. No load test, penetration test, formal security review, E2EE, retention policy or deletion workflow is claimed.

**Next phase:** Phase 6 — Chat collaboration and security (presence, typing, delivered/read receipts, unread states, and deployment security validation).

## 2026-12-01 — Phase 6 chat collaboration and security baseline completed

**Milestone:** Phase 6 — Chat collaboration and security.

**Implementation completed:**

- Added the PostgreSQL/Drizzle `message_receipts` table and additive migration `0003_odd_zeigeist.sql`, with unique message/recipient receipts and indexes for per-user unread queries.
- Message persistence now creates an unread receipt for each other active conversation member in the same transaction as the message.
- Added Socket.IO delivery acknowledgements, cursor-based read acknowledgements, sender-facing receipt events and recipient unread-count events.
- Added multi-socket presence snapshots/transitions scoped to active conversation peers. A user's final active socket disconnect is required before their offline transition is emitted.
- Added ephemeral typing start/stop state, per-user aggregation across sockets, a 3.5-second expiry and process-local rate limiting.
- Updated the chat UI with online state, typing indicator, sent/delivered/read status, unread badges and live last-message previews.
- Added a security model note defining receipt/presence semantics, session/member authorization, the process-local deployment boundary and encryption claims.
- Updated ADR-018, Phase 1 API/socket/data-model contracts, D-15 semantics, the plan, feature status and test evidence register.

**Security and scope:** Chat events revalidate the database-backed session and current active membership. Receipt writes, message sends and membership changes serialize on conversation locks. Presence/typing/rate-limit state is single-process and needs a shared adapter/store for multi-node deployment. Message text remains plaintext in PostgreSQL at the application layer; E2EE is not implemented or claimed. Production TLS/WSS, Secure cookie, HSTS, CSP and database/backup encryption at rest remain unverified (D-11). Data retention/deletion remains pending (D-12). No message edit/delete, attachments, persistent notification inbox or external push/email was introduced.

**Verification:** `ARCHIVE_PHASE6_RESULTS=1 corepack pnpm test:phase6` passed on 1 December 2026. The isolated harness reported **13 verification gates passed, 0 failed** and the Node API/database suite reported **31 passed, 0 failed**. It applied all migrations to a fresh PostgreSQL instance, verified receipt indexes, tested multi-socket presence, typing expiry, delivery/read receipt persistence, unread count transitions, membership/session authorization and existing Phase 5 behavior. Workspace type-checks and production builds passed; live API liveness/readiness and graceful shutdown passed. Only the phase-specific temporary Compose resources were removed.

**Known limitations:** The frontend was type-checked and production-built; browser-driven UI E2E, screenshots, load testing, multi-node presence, penetration testing and formal security review remain outstanding.

## 2026-12-01 — Phase 7: social provider integration foundation

Implemented mock-first social-account management: adapter contract, deterministic fixtures for three demo profiles, persistent account connection/disconnection, normalized mock metric retrieval, ownership checks, frontend account-management UI and capability reporting. Live OAuth, token storage/refresh, live publishing and provider permission validation remain deferred.

## 2026-12-01 — Phase 8: social analytics dashboard

Delivered a lazy-loaded dashboard with combined audience, account count, mean reported engagement rate, content counts, audience/engagement/content comparison charts, metric details and explicit fetch-all refresh. Loading, empty/error states and responsive styling are included. Dashboard data remains mock-only; no historical trend or growth is inferred.

## 2026-12-01 — Phase 9: Content management and calendar completed

- Added `posts` schema and migration with owner FK, title, text body, JSON account targets, draft/planned status, planned timestamp, IANA timezone and updated timestamps.
- Implemented authenticated create/list/detail/edit/delete Hono routes with origin checks, strict input validation, active-account ownership checks, timezone validation, future-only planning dates and per-user isolation.
- Implemented content editor and preview, account selection, draft list, edit/delete and monthly planner calendar.
- Planner dates are displayed in the selected/browser timezone, stored as UTC instants and accompanied by an IANA timezone identifier. Planner dates do not initiate publishing. Uploads and dedicated media storage remain excluded; optional external image URLs are stored as references only.
- Verification: `ARCHIVE_PHASE9_RESULTS=1 corepack pnpm test:phase9` — 19 gates passed, 0 failed; existing API suite 34/34 passed; CRUD integration flow verified create/list/detail/update/delete, draft/planned transitions, account target validation, invalid timezone, past date, cross-user access denial, typecheck, build and API readiness/shutdown.
- Browser E2E and screenshots are still outstanding.

## 2026-12-01 — Phase 10: Scheduling and publishing workflow completed

- Added PostgreSQL publishing jobs/attempt persistence and migrations.
- Implemented due-job processing with safe locking, state transitions, idempotency and duplicate-run protection.
- Added mock publisher, attempt logs, exponential retry, terminal failure and manual retry flow.
- Integrated scheduled publishing state into the content planner UI.
- Verification: `ARCHIVE_PHASE10_RESULTS=1 corepack pnpm test:phase10` — 21 gates passed, 0 failed; 34 existing API tests passed; isolated live integration verified scheduled mock success, repeated worker runs/duplicate prevention, 5 retry attempts, terminal failure, manual retry, content workflow, typecheck, build, API readiness and graceful shutdown.
- No live provider publishing. Browser E2E and screenshots remain outstanding.

## 2026-12-01 — Phase 11 started: live integration readiness audit

- Reviewed existing social adapter, routes, provider capability flags, and project provider-selection decisions.
- Documented provider onboarding/security gates and integration readiness checklist.
- No provider is selected and no authorized live test access/credentials are present, so no live operations were implemented or claimed.
- Phase 11 remains in progress pending platform selection and access.

### Phase 11 — provider-neutral security groundwork

- Added AES-256-GCM social secret encryption/decryption primitives and OAuth state digest/constant-time verification utilities.
- Added isolated tests for round-trip encryption, IV uniqueness, tampering, invalid keys/payload versions and OAuth state checks.
- Validation: isolated security tests (4/4), workspace typecheck and builds passed. Full API test suite was invoked without the Phase-specific isolated DB setup and failed due missing DATABASE_URL; the failure was environmental/setup-related, not a test assertion.

## 1 December 2026 — External image URL support

- Added nullable `image_url` fields to posts and chat messages via additive migration `0008_external_image_urls`.
- Post composer, preview, editing and content list now support an optional HTTP(S) image URL.
- Chat composer and persisted realtime/history message payloads support an optional HTTP(S) image URL; text or URL is required.
- URLs only: no image upload, binary storage, proxy or media service.
- Updated scope, requirements, architecture/security and project-status documentation and test gates.
- Workspace typecheck and production build passed; Phase 10 isolated PostgreSQL integration suite passed (34 API tests plus content/publishing integration gates).

## 1 December 2026 — Architecture direction clarified

Nexus is confirmed as a platform with its own posts and messaging persisted in PostgreSQL. Optional external image URL references are supported, but image files are not hosted. Phase 11 is re-scoped from live social integration to core consolidation, end-to-end QA and report evidence. Live provider integrations are optional/deferred.

## 2026-12-10 — Phase 11 browser E2E and UI evidence

- Added Playwright 1.65.2 workspace dependency, Chromium and Firefox projects, three browser journeys, and a disposable PostgreSQL/API/Vite runner.
- Browser verification passed 6/6 tests: authentication/session lifecycle; direct and group chat with image-link messages and realtime read receipts; planner CRUD and planned dates; mock social-account connection and analytics refresh.
- Captured sanitized Chromium screenshots for the workspace, chat, planner and analytics in docs/evidence/screenshots/.
- Corrected the Overview page's stale “Coming in Phase 5/8/9” badges and placeholder copy; module cards now describe the implemented features and mock-data limitations.
- Archived the passing browser run in docs/evidence/phase-11-e2e-results.log. The isolated runner removed its own PostgreSQL container, volume and network; the normal Nexus database was not touched.
- Workspace type-check and production build passed after the UI change.
- Still open: integrate the provider-neutral encryption/OAuth-state groundwork into a secure persistence/state lifecycle, and record the decision on live social-provider scope. No live OAuth or publishing is claimed.

## 2026-12-10 — Phase 11 security groundwork audit

- Audited the AES-256-GCM token helper and OAuth-state digest/verification helper.
- Found the nested token-vault tests were not included by the API workspace's standard test glob. Updated the API test script to include social/security tests.
- Standalone security tests passed 4/4. The Phase 10 isolated PostgreSQL harness then passed 22 gates and 38 API/database/provider/security tests, including the four token-vault/OAuth-state tests.
- No token schema or OAuth endpoints were added: the current mock-only boundary intentionally stores no provider secrets. Key configuration/rotation, AAD binding, encrypted persistence and one-time OAuth-state lifecycle depend on a selected live provider.
- Added docs/phase-11/security-integration-audit.md with concrete integration gaps and acceptance criteria.
- Recommended deferring live social integrations for the current release; explicit product-owner confirmation remains pending.

## 2026-12-10 — Phase 11 responsive browser evidence

- Added 390x844 mobile viewport checks to the Chromium browser journeys for workspace, chat, planner and analytics.
- The checks initially exposed analytics Recharts tooltip content extending outside the chart and increasing document width to 611px at a 390px viewport.
- Added overflow clipping to the analytics chart viewport; reran the full suite and verified all four areas have no horizontal document overflow at 390px.
- Captured eight sanitized screenshots: desktop and mobile views of workspace, chat, planner and analytics.
- Final extended Phase 11 browser run: 8/8 tests passed across Chromium and Firefox, including forgot-password and reset-password screens; isolated PostgreSQL container, volume and network cleaned up.

## 2026-12-10 — Phase 11 closure and release boundary

- Recorded the release scope as mock-only for social integrations: no live provider, OAuth, token refresh or live publishing is part of this release. Provider onboarding and the existing OAuth/token-vault primitives remain a future-phase concern, not a Phase 11 blocker.
- Implemented and verified account password recovery: generic known/unknown-email responses; cryptographically random 32-byte tokens with only SHA-256 hashes persisted; 30-minute expiry; single-use redemption; per-IP and per-email throttling; Argon2id password update; and revocation of all existing sessions.
- Added forgot-password and reset-password frontend routes. Browser coverage now passes in Chromium and Firefox.
- Production email delivery uses Resend and requires `RESEND_API_KEY` plus a verified-sender `MAIL_FROM` configuration. Local development logs a reset link without credentials. Live production email delivery was not tested because deployment credentials/domain are not configured; this is listed as a deployment prerequisite.
- Final evidence: Phase 11 browser suite 8/8; isolated Phase 10 harness 22/22 gates and 39/39 API/database/provider/security tests; workspace typecheck, production build, formatting and diff checks passed. No commit or push was made.

## 2026-12-10 — Phase 12 initial integration and quality hardening baseline

**Browser E2E and responsive coverage:** Added `e2e/security.spec.ts` with cross-user social-account isolation checks (list, metrics and disconnect), untrusted-Origin mutation rejection, anonymous route protection and keyboard focus/label checks. Added authenticated responsive coverage across 360, 390, 768, 1024 and 1440 CSS-pixel widths for workspace, chat, planner, accounts and analytics. The complete suite passed **14/14 tests** across Chromium and Firefox (seven tests per browser).

**Test-runner correction:** The expanded suite initially exhausted the real five-per-hour registration allowance because several specs shared one API process. The runner now restarts only its disposable API between spec files and browser projects. It does not disable or weaken production rate limits, and it preserves the isolated PostgreSQL database across each browser journey. The final run passed.

**Load/reliability smoke:** Added `scripts/test-phase-12.sh`, `scripts/phase12-load-smoke.mjs` and `corepack pnpm test:phase12`. The isolated runner creates a fresh PostgreSQL database, applies migrations, starts the API and sends 400 HTTP requests at concurrency 10 to liveness and database-backed readiness. The final post-dependency-update run passed 7/7 gates with zero request failures; p95 was 22.3 ms for `/health` and 16.7 ms for `/health/ready`. API shutdown and isolated Compose cleanup passed. This is a bounded local smoke test, not a production capacity test.

**Security/dependency review:** `corepack pnpm audit --prod` initially reported two high and one moderate advisory. Updated `drizzle-orm` to 0.45.2+, `@hono/node-server` to 2.1.3+ and the transitive `ws` package to 8.23.0+ via pnpm override. The final production audit reports no known vulnerabilities. Reviewed authentication/session lifecycle, ownership scoping, Origin/CORS, validation, generic errors, logs, environment examples and secret patterns. Gitleaks was not installed, so the source scan was targeted regex only; this is not a comprehensive secret scan or formal security audit.

**Regression verification after dependency updates:** Phase 10 isolated harness passed **22/22 gates and 40/40 API/database/provider/security tests**, including a new worker-recovery test that simulates an abandoned processing lease and verifies the restarted worker requeues and completes the persisted job. Workspace typecheck and production builds passed. The Phase 12 Playwright suite passed **14/14 tests** across Chromium and Firefox, including keyboard tab order, accessible labels and visible focus. `git diff --check` and Prettier checks passed for the modified source/documentation files.

**Remaining Phase 12 work:** Longer-duration Socket.IO reconnect/soak tests remain open. Automated axe/screen-reader accessibility review and production-scale load are also not claimed. Production-scale capacity, multi-node presence/rate limiting, disaster recovery and formal penetration testing remain outside this verification pass.

**Evidence:** `docs/evidence/phase-12-e2e-results.log`, `docs/evidence/phase-12-load-results.log`, `docs/evidence/phase-12-dependency-audit.log`, `docs/phase-12/test-matrix.md` and `docs/phase-12/security-review.md`.

## 2026-12-10 — Phase 12 completion hardening

- Added a 30-cycle authenticated Socket.IO disconnect/reconnect test using the same client, with successful conversation rejoin after every cycle, followed by a 30-second live connection soak with periodic authorized membership acknowledgements.
- Added `@axe-core/playwright` and axe scans for workspace, chat, planner, accounts, analytics, profile settings, login and password recovery. Initial scans exposed insufficient contrast and a mismatched brand accessible name; corrected the affected CSS colors and removed the redundant aria-label. Both Chromium and Firefox scans now report zero serious/critical violations.
- Added `.gitleaks.toml` with narrow allowlist entries for the fixed dummy browser-test password and fake reset token. Gitleaks scanned the working tree and all 24 available Git commits; no leaks found. Added `.github/workflows/secret-scan.yml` for future push/PR scans. Hosted CI has not run until push.
- Final browser suite: 18/18 tests passed (nine Chromium, nine Firefox). API/database suite: 40/40 tests passed. Existing 22/22 Phase 10 gates and 400-request Phase 12 local load smoke remain green.
- Residual release gates: manual screen-reader evaluation, production-scale/multi-node load, multi-instance rate limiting/presence, production deployment controls, formal penetration testing and disaster recovery. Phase 12 is closed for its defined local integration/quality scope without claiming those external validations.

## 2026-12-10 — Phase 13 deployment preparation started

- Connected the ItsPinion/Nexus Git repository to a new Vercel Hobby project named nexus-web under the existing itspinion's projects team.
- Configured the project for the apps/web Vite workspace, Node.js 22.x and monorepo source access. Preview deployments retain SSO protection; production is configured for public access.
- Added apps/web/vercel.json so React Router client-side routes resolve to the SPA entry point on direct navigation and refresh.
- Local frontend production build passed with corepack pnpm --filter @nexus/web build.
- No deployment was created: GitHub main is two commits behind the local Phase 12-complete branch, and VITE_API_URL cannot be configured until the API origin is selected.
- Inspected the current backend runtime: Hono and Socket.IO share one Node HTTP server; the publishing worker currently polls every 10 seconds in-process. Presence, typing and rate-limit state remain process-local. The API/worker target is therefore still an explicit architecture decision.
- Recorded the deployment topology, current Git gate, environment-variable checklist, cookie/Origin considerations and database backup/restore prerequisites in docs/phase-13/deployment-architecture.md.
- Existing untracked files a and test.py were left untouched. No Git commit or push was made.

## 2026-12-10 — Phase 13 API packaging and worker separation

- Added a Docker image for the API workspace and its workspace dependencies, plus a matching `.dockerignore`.
- Added `start` and `start:worker` package scripts and a one-shot publishing worker entry point. `PUBLISHING_WORKER_ENABLED=false` disables the existing 10-second in-process loop on the API host while preserving the default loop for local development.
- Built `nexus-api:phase13` locally and smoke-tested the container liveness endpoint (HTTP 200) with the scheduled worker disabled.
- Applied migrations to a separate disposable PostgreSQL 17 container, ran the image's one-shot `pnpm start:worker` command, verified a clean `processed: 0` result, and removed the temporary database.
- API type-check passed. The canonical isolated Phase 10 harness passed 22/22 gates and 40/40 API/database tests after these changes; disposable PostgreSQL resources were cleaned up.
- Selected a provisional Azure Container Apps + Neon deployment path based on Azure for Students credit and the existing persistent API architecture. Azure CLI is not installed and no Azure Student subscription is signed in on this workstation, so no cloud resource has been created.
- Updated the Phase 13 plan and architecture, test, feature, decision and evidence records. Existing untracked files `a` and `test.py` remain untouched. No commit or push was made.

## 2026-12-10 — Phase 13: Neon + Drizzle database setup prepared

- Confirmed the application already uses Drizzle ORM, Drizzle Kit, PostgreSQL schema definitions and committed SQL migrations in packages/db; no ORM rewrite or new database abstraction was needed.
- Selected Neon PostgreSQL for hosted persistence and separated the pooled runtime URL (DATABASE_URL) from the direct migration URL (MIGRATION_DATABASE_URL).
- Updated the postgres.js Drizzle client for a conservative per-process pool and disabled named prepared statements for compatibility with Neon transaction pooling.
- Updated Drizzle Kit to use the direct migration URL when supplied while preserving the localhost fallback for existing local development.
- Added environment validation tests and documented the secure Neon provisioning sequence.
- Clarified that Neon is independent of API/worker compute hosting. Azure is no longer a database prerequisite; the API host remains a separate architecture decision.
- No Neon account/project was created, no credentials were added, no production migration was applied, and no deployment or push was performed.

## 2026-12-10 — Neon project provisioned and Drizzle schema deployed

- Created the dedicated Neon project nexus in AWS Singapore (aws-ap-southeast-1) with PostgreSQL 17, a main branch and nexus database.
- Added a least-privilege nexus_app read/write role for the public application schema; retained nexus_owner for schema migrations.
- Stored the pooled runtime URL and direct owner migration URL in ignored local .env.neon files with mode 0600. No connection string or password is recorded in source control or documentation.
- Applied all 10 committed Drizzle migrations through Drizzle Kit using the direct connection.
- Neon catalog verification found 11 application tables and the migration journal; a read query using nexus_app succeeded.
- Started the API using the Neon runtime env file. /health and /health/ready both returned HTTP 200; database readiness was confirmed.
- API/worker production hosting and public Vercel deployment remain separate and are not claimed complete.

## 2026-12-11 — Phase 13 Vercel deployment architecture implemented

- Verified both connected Vercel projects and their assigned domains: nexus-web at https://nexus-web-green.vercel.app and nexus-api at https://nexus-api-vert.vercel.app. Configured the Vite and Hono framework presets, Node.js 22.x and the apps/web / apps/api monorepo roots with workspace-source access.
- Configured the web project's same-origin /api rewrite to the backend; VITE_SOCKET_URL points to the backend only in production. The API's DATABASE_URL, DATABASE_URL_DIRECT and WEB_ORIGIN variables are production-only, so preview deployments do not inherit production database credentials.
- Added a Vercel Hono entrypoint, a dedicated Socket.IO Vercel Function, Postgres adapter configuration using the direct Neon URL, and migration 0010_socket_io_attachments. Added cross-instance room-based presence lookup and a reconnecting WebSocket client that reloads state after each connection.
- Kept local development compatible by setting the same Socket.IO path in the local Node server. No separate Azure/container host is required for the current Vercel Functions architecture.
- Added POST /internal/publishing with timing-safe Bearer secret validation, bounded batch processing and focused unit tests. Added a GitHub Actions workflow that triggers the endpoint every five minutes and supports manual dispatch. The Vercel WORKER_SECRET and GitHub NEXUS_WORKER_SECRET are not configured yet.
- Added focused tests for API environment validation and worker endpoint authorization: 6 passed, 0 failed. Full workspace type-check passed, including the new server.ts and api/socket-io.ts entrypoints. Frontend TypeScript/Vite production build passed (499 modules). git diff --check passed.
- Neon has 11 committed Drizzle migrations applied, including the Socket.IO adapter attachment table. Vercel production variables already contain the pooled runtime URL, direct adapter URL and exact frontend origin; values are not copied into this log.
- The first isolated migration attempt exposed a portability defect: migration 0010 granted permissions to the Neon-only nexus_app role unconditionally. Made those grants conditional on that role existing. The fresh-database Phase 10 harness then passed **22/22 gates and 46/46 tests**, including the full API/database suite, 30 chat reconnect cycles, 30-second soak, publishing retries, API liveness/readiness and graceful shutdown. Its temporary container, volume and network were removed.
- Vercel Git-connected production builds were then triggered from commit 5d62a52. Their install logs showed pnpm 10 skipped the argon2 and esbuild install scripts. Added both to root pnpm.onlyBuiltDependencies so a fresh Vercel install explicitly runs these trusted native/build scripts; verified argon2 hashing and verification locally after the change. The corrected commit supersedes the first deployment attempt. Remaining gates: configure the worker and Resend secrets, run browser E2E against actual domains, and complete backup/restore. Process-local rate-limit and typing-expiry state remain limitations for high-scale multi-instance service.

## 2026-12-11 — Vercel native dependency install scripts

- Inspected the first Vercel API build logs and found pnpm 10 ignored the install scripts for argon2 and esbuild. This can leave the native password-hashing module without its runtime binding even when TypeScript compilation succeeds.
- Added root-level pnpm.onlyBuiltDependencies entries for the trusted argon2 and esbuild packages so Vercel's fresh pnpm install runs their required install scripts.
- Ran pnpm rebuild for both packages locally, verified argon2 hash/verify behavior, and reran the full workspace type-check successfully.
- The first 5d62a52 Vercel deployments were still in the build/deploy queue when the correction was prepared; a follow-up commit will trigger the corrected builds.

## 2026-12-17 — Publishing worker reliability and CI hardening

- Reviewed the deployed Nexus API, Socket.IO function, Neon integration, scheduled publishing workflow and current repository checks.
- Made publishing job claims and their `publishing_attempts` audit-row insertion atomic in one PostgreSQL transaction. A process crash can no longer leave a newly claimed job in `processing` without its corresponding attempt record.
- Hardened stale-lease recovery: abandoned processing jobs with expired or missing lock timestamps are reclaimed or marked failed according to the retry limit; their matching in-progress attempt is finalized with `WORKER_INTERRUPTED` and a completion timestamp.
- Added a PostgreSQL-backed regression case for interrupted attempt recovery and verified that the old attempt remains in history while the retry succeeds.
- Enforced the documented 32-character minimum for the scheduled publishing worker bearer secret and added coverage for a missing or weak secret.
- Added GitHub Actions CI for frozen pnpm installation, PostgreSQL 17 migrations, workspace type-check, production build, API/database tests and focused formatting checks.
- Refreshed Phase 13 plan, feature-status and deployment notes to reflect the live Vercel/Neon topology and the successful scheduled endpoint call. A zero-job result confirms endpoint authentication and invocation; it is not evidence that a real due post was published.

## 2026-12-17 — Clerk migration staging and isolated Preview environment

- Implemented Clerk authentication on `feat/clerk-auth-migration` for the Vite/React frontend, Hono API and Socket.IO handshake/event revalidation. Existing-user linking requires a verified primary email and preserves Nexus UUIDs and roles; duplicate Clerk identity claims are rejected.
- Added Drizzle migration `0011_clerk_auth`, the Clerk user ID schema/index, updated E2E helpers for pre-created Clerk test users, and removed the Nexus-owned password/reset/session implementation.
- Configured Vercel Clerk key scopes: Production uses the live Clerk key pair; Preview uses the test Clerk key pair. The web project has only its public Clerk publishable key and browser API/socket configuration; backend keys and database credentials were removed from that project.
- Scoped API database credentials to Production and configured a separate `nexus_preview` database for Preview. Created the restricted `nexus_preview_app` runtime role and set Preview pooled/direct connection variables separately; Production continues to use the original `nexus` database.
- Applied the committed Drizzle migration chain, including `0011_clerk_auth`, to `nexus_preview` only. Production `nexus` was not migrated and its existing auth schema remains unchanged.
- Workspace build passed. Clerk middleware, existing-user linking, new-user provisioning, email-verification rejection, duplicate-identity protection, API auth and Socket.IO tests passed against the isolated Preview database.
- The first full test run used the local Production database and exposed that the Production schema does not yet contain `clerk_user_id`; the test was stopped before any migration was applied there. All subsequent database-backed migration tests were directed to `nexus_preview`.
- The chat integration suite originally crossed the fixed 60-second rate-limit window because it sent network-backed test messages sequentially. Added injectable clock support for test instances, deterministic limiter boundary coverage, and isolated the chat test limiter; production defaults remain unchanged.
- Local commit `feat(auth): migrate Nexus authentication to Clerk` was created. The local desktop's GitHub HTTPS push has no credential helper, so the branch is being published through the authenticated GitHub connection. No Production deployment or Production schema migration has been performed.

## 2026-12-18 — Phase 1 technical baseline reconciled

- Reviewed Phase 1 requirements, acceptance criteria, role/permission model, conceptual data model, open decisions and the phase execution plan against the implemented Nexus schema and the current release scope.
- Clarified that live social-provider OAuth, metrics and publishing are deferred; this release uses deterministic mock-provider behavior.
- Reconciled the permissions baseline with implemented user ownership and owner-managed group membership; no admin console or global admin bypass is included in the release.
- Added an implementation ER diagram and mapped conceptual entities to actual Drizzle tables, including the distinction between mock-derived metrics, JSONB post targets, publishing jobs/attempts, receipt-derived unread state and Socket.IO adapter infrastructure.
- Documented the Vercel HTTPS and Neon TLS/AES-256 at-rest provider boundary; no application-layer message encryption/E2EE is claimed.
- Recorded the tested runtime/browser matrix and local health/readiness smoke threshold without presenting it as a production SLA.
- Corrected stale Phase 1 validator assumptions and added `corepack pnpm test:phase1` to CI. The revised validator passed **153/153 checks**; full CI and secret scan passed.
- Updated the evidence register and retained the work on branch `docs/phase-1-technical-review` in [PR #2](https://github.com/ItsPinion/Nexus/pull/2). The PR remains open because stakeholder approvals are still required.

## 2026-12-19 — Clerk Production cutover and release verification

- Merged Clerk authentication PR #1 into `main` as `b445becad81ebd44146e1526ebc773cafdc725e7`. The merged application replaces Nexus-owned password/session auth with Clerk for the web app, Hono API and Socket.IO.
- Applied Drizzle migration 0011 to Production. It adds nullable unique `users.clerk_user_id` and relaxes the legacy `password_hash` NOT NULL constraint for Clerk-provisioned users. It does not drop or clear existing password hashes, user rows, sessions or password-reset tables.
- Post-migration read-only counts: six user rows, six awaiting Clerk linking, twelve legacy session rows, zero null password hashes, zero password-reset-token rows, and twelve Drizzle migration-journal records.
- Production web/API deployments from the merged commit both reached READY. The production aliases are `nexus-web-green.vercel.app` and `nexus-api-vert.vercel.app`; HTTP smoke checks returned 200 for web / and /login, API /health and /health/ready (database status ok).
- GitHub post-merge CI run #46 and Secret Scan #107 passed.
- GitHub Actions publishing worker manual run #23 passed with authenticated HTTP 200 and processed: 0. The controlled mock due-job path had separately reached succeeded with one persisted publishing attempt.
- The project owner waived a separately managed backup/restore workflow; this is an accepted operational risk and no independent backup is claimed. Clerk manages authentication email delivery; no Nexus Resend sender is required for Clerk verification or password reset.
- The project owner confirmed on 19 December 2026 that the Production Clerk login test completed successfully. This is owner-reported sign-in smoke evidence; no screenshot, browser trace or independent automation artifact was supplied. The existing 34/34 Production browser E2E was run before Clerk cutover against legacy auth and is not Clerk Production E2E. Verified-email account linking, profile persistence, logout/session restoration and authenticated Socket.IO remain separate checks unless explicitly confirmed.

## 2026-12-19 — Main-branch reconciliation and documentation refresh

- Reviewed the GitHub pull-request inventory for `ItsPinion/Nexus`. PR #1 (Clerk migration), PR #2 (Phase 1 requirements/design baseline) and PR #3 (Phase 13 handover) are merged into `main`; there are no open pull requests. Remaining historical branch refs are not additional open PR work and were not force-merged or deleted.
- Verified the current Production web/API Vercel deployments are READY from `main` commit `2006eba`. The web bundle's live Clerk publishable key embeds Frontend API hostname `clerk.nexus-web-green.vercel.app`.
- The project owner confirmed no custom domain is available for Nexus. Clerk's current Production instructions require an owner-controlled domain and DNS records; therefore the current Production Clerk domain setup is not supported. The Production browser screenshot shows an indefinite session-restoration screen. The exact failing browser network request has not been captured.
- Verified the same-origin web `/api/*` rewrite reaches the Hono API. An unauthenticated `GET /api/v1/users/me` returns the expected HTTP 401. The API runtime log review contained no authenticated profile request for the observed session.
- Reconciled the deployment architecture, Production runbook, feature status, plan, evidence register, README and documentation index. Added `docs/phase-13/current-production-status-2026-12-19.md` as the current source of truth for deployment, database state, authentication blocker and open gates.
- Preserved the accepted project-owner decision to waive separately managed backups. No Production accounts, identity links, database rows, credentials or environment variables were modified by this documentation pass.

## 2026-12-19 — Hosted Vercel demo Clerk Development key alignment

- Verified Vercel Production-scoped Clerk variables without exposing secret values. The API project already used a Clerk Development `pk_test_`/`sk_test_` pair, but the web project's Production publishable key was still `pk_live_`.
- Updated the web Production `VITE_CLERK_PUBLISHABLE_KEY` to the exact Development publishable key configured on the API. Confirmed the published Vite bundle embeds the Development Frontend API host `main-sawfly-3461.clerk.accounts.dev`.
- Redeployed web and API from the same `main` commit `335070b61c7c9250cfbec0c5c53a1cb1273663d8`. Both deployments reached READY and retained the project aliases.
- Verified web `/`, `/login` and `/register` return HTTP 200; API `/health` and Neon-backed `/health/ready` return HTTP 200; unauthenticated profile/conversation routes return the expected 401. Selected 30-minute Vercel runtime error summaries returned no errors.
- No application source, database schema, Production records or credentials were changed. The web's public publishable key was aligned; server-side secret values were not exposed in documentation.
- Recorded E-050. This is a hosted demo/test configuration because the Vercel Production target deliberately uses Clerk Development. A signed-in hosted browser journey remains open; no live Clerk Production user-flow verification is claimed.

## 2026-12-19 — Full remote branch reconciliation

- Enumerated all remote refs in `ItsPinion/Nexus`: `main`, `docs/phase-1-technical-review`, `feat/clerk-auth-migration` and `phase-13-production-readiness`.
- Rechecked all PRs: #1 Clerk migration, #2 Phase 1 requirements/design and #3 Phase 13 handover are merged; there are zero open PRs.
- Compared the Phase 1 design/CI files and core Clerk source, migration, schema and E2E files directly on `main` versus their historical branches. The checked file pairs have identical Git blob SHAs.
- Reviewed the Phase 13 branch's older deployment architecture/runbook/Neon files. Rather than merge stale deployment snapshots over newer main content, restored still-valid details to the current main documents: Vercel route/function mechanics, PostgreSQL connection-role/pool split, Socket.IO function boundaries, CORS/routing notes, and the dated 11 December isolated Neon snapshot restore evidence.
- Added `docs/evidence/main-branch-reconciliation-2026-12-19.md` and indexed it as E-051.
- Did not force-push, delete or overwrite historical branches. The divergence/ahead counts from GitHub compare are documented as commit-graph differences after PR integration; they are not missing-file counts.

## 2026-12-20 — Nexus v1.0.0 release preparation

- Standardized the root, web, API, database and shared workspace package versions at 1.0.0.
- Reworked the README and feature-status document around the agreed MVP/demo release scope; added a dedicated v1.0.0 release record and changelog.
- Updated the development plan, Phase 13 status and operations runbook to distinguish release-complete work from explicitly deferred Clerk Production, live-provider, hosted authenticated-browser and expanded operations work.
- Preserved the evidence boundary: local integration tests and infrastructure smoke checks are not described as a successful hosted authenticated-user journey.
- Prepared the release tag v1.0.0 on the consolidated main branch. No feature branches or application behavior changes are part of the release preparation.
