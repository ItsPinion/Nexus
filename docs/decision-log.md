# Architecture and Product Decision Log

Decisions are dated and classified as **Adopted**, **Provisional**, or **Pending**. Revisit a decision when project evidence shows that it no longer fits.

## ADR-001 — Use PostgreSQL as the single application database

**Status:** Adopted
**Date:** 30 November 2026
**Decision:** Use PostgreSQL for users, social connections, metrics, posts, schedules, conversations, messages, and receipts.
**Rationale:** These entities have clear relationships and transactional requirements. A second MongoDB database would add operational and data-consistency complexity without a demonstrated need.

## ADR-002 — Use Hono instead of Express

**Status:** Adopted
**Date:** 30 November 2026
**Decision:** Use Hono for the HTTP API.
**Rationale:** This is an explicit project requirement from the developer. The current API uses Hono on Node.js.

## ADR-003 — Use Socket.IO for realtime communication

**Status:** Adopted
**Date:** 30 November 2026
**Decision:** Use Socket.IO for chat events, presence, and receipt updates.
**Rationale:** It provides a structured event-based client/server model. It is attached to the same Node HTTP server used by the Hono Node adapter.

## ADR-004 — Do not add dedicated media storage

**Status:** Adopted
**Date:** 30 November 2026
**Decision:** No dedicated media/object-storage service is part of the project architecture.
**Rationale:** The developer explicitly excluded media storage. Post media handling must be designed around this constraint and documented accurately.

## ADR-005 — Use a pnpm monorepo and modular monolith

**Status:** Adopted
**Date:** 30 November 2026
**Decision:** Keep the web app, API, database package, and shared package in one repository. Organize backend code by feature module.
**Rationale:** Shared types and coordinated changes are easier to manage in one codebase at this project stage. Separate deployable services are not required by the current scope.

## ADR-006 — Use provider-neutral mock social integrations first

**Status:** Provisional
**Date:** 1 December 2026
**Decision:** Develop the dashboard against a provider-neutral adapter and deterministic mock accounts/data. Do not select a live social platform for the MVP.
**Rationale:** Real access depends on provider developer-app approval, permissions, quotas, eligible account types and platform rules. Revisit only when project requirements and actual access are known.

## ADR-007 — Exclude E2EE from the MVP

**Status:** Provisional
**Date:** 1 December 2026
**Decision:** The MVP security baseline is TLS in transit and deployment-managed encryption at rest for production database/storage. End-to-end encryption is outside the first release.
**Rationale:** This provides a bounded, achievable baseline without claiming the server cannot read message content. Any later E2EE work requires a threat model, reviewed protocol, key lifecycle and implementation tests.

## ADR-008 — Use Node.js runtime initially

**Status:** Adopted
**Date:** 30 November 2026
**Decision:** The current application targets Node.js (repository engine requirement is Node >=22).
**Rationale:** Hono's Node adapter and Socket.IO can share a Node HTTP server. The connected development machine currently runs Node 24.21.0.

## ADR-009 — Make workspace setup reproducible through Corepack and a single lockfile

**Status:** Adopted
**Date:** 30 November 2026
**Decision:** Pin pnpm through the root package's `packageManager` field, invoke workspace scripts through Corepack, maintain one root `pnpm-lock.yaml`, load local environment variables from the owning app/package, and make the PostgreSQL host port configurable for isolated tests.
**Rationale:** The clean-checkout test exposed that a missing root workspace declaration and direct `pnpm` calls prevented a reliable frozen-lockfile install on a machine without a global pnpm executable. A single workspace lockfile and Corepack invocation make installation consistent. Package-local dotenv loading makes Drizzle CLI and API startup consume the intended local environment file. The configurable database port lets tests run without disturbing the developer's normal database.

## ADR-010 — Keep the first release text-based and storage-free

**Status:** Provisional
**Date:** 1 December 2026
**Decision:** The MVP accepts text post/message content with optional external image URL references. Image/video/file uploads, media proxies and dedicated storage are out of scope.
**Rationale:** URLs avoid binary storage and upload infrastructure. URL previews are best-effort and the application does not host the files.

## ADR-011 — Prioritize collaboration before live social integrations

**Status:** Provisional
**Date:** 1 December 2026
**Decision:** Prioritize authentication, application shell, persistent direct/group chat and core realtime behavior for P0. Develop mock social account, analytics, text drafting and scheduling workflows as P1. Defer live platform integrations to P2.
**Rationale:** The collaboration path can be delivered and tested without external platform approvals. Mock social workflows preserve progress while provider access remains unknown. Project-head/department approval is still required.

## ADR-012 — Protect local PostgreSQL configuration and limit host exposure

**Status:** Adopted

**Date:** 1 December 2026

**Decision:** Keep the Compose database credentials and Drizzle connection URL in the DB package's ignored local environment file. Publish the PostgreSQL host port on 127.0.0.1 only. Keep development-only values in the example file; protect actual local environment files with mode 600.

**Rationale:** The database does not need to be reachable from other network interfaces for local development. A single DB package environment file keeps Compose and Drizzle credentials aligned while avoiding committed secrets.

## ADR-013 — Defer development user fixtures until authentication is designed

**Status:** Adopted

**Date:** 1 December 2026

**Decision:** Phase 2 leaves the users table empty. Do not insert sample/demo users until Phase 3 defines password hashing, account lifecycle and authentication test fixtures.

**Rationale:** A user row requires a valid password-hash format and lifecycle assumptions. Placeholder or plaintext demo credentials would create misleading or unsafe defaults. The Phase 2 seed command is an explicit no-op and is safe to repeat.

## ADR-014 — Implement shared API error and readiness foundations

**Status:** Adopted

**Date:** 1 December 2026

**Decision:** Implement request IDs, JSON success/error envelope helpers, generic unexpected-error responses, reusable Zod JSON-body validation, and a database-backed /health/ready endpoint. Keep /health as a database-independent liveness probe.

**Rationale:** Correlation IDs and stable error shapes improve debugging and client consistency. Separate liveness/readiness semantics prevent a live process from being reported as ready when PostgreSQL is unavailable. Product endpoints remain deferred.

## ADR-015 — Implement the Phase 3 authentication baseline

**Status:** Adopted for Phase 3 implementation; formal Phase 1 stakeholder sign-off remains pending
**Date:** 1 December 2026

**Decision:** Implement registration with `displayName`, normalized email and a 12–128-character password; hash passwords with Argon2id (19,456 KiB memory, two iterations, parallelism one); use opaque 32-byte access and refresh tokens with 15-minute and seven-day lifetimes; store only SHA-256 token hashes; rotate refresh tokens and revoke a token family on replay; keep access tokens in frontend memory and refresh tokens in a path-scoped HttpOnly cookie; require exact Origin checks; and apply the approved single-process IP rate limits.

**Authorization boundary:** Public signup creates only `user` accounts. The existing `admin` enum is retained, but no public promotion path or global admin bypass is created. Profile operations are self-scoped and only `displayName` is editable.

**Rationale:** These defaults provide a bounded authentication/session implementation that can be tested with the existing Hono, PostgreSQL/Drizzle and Socket.IO architecture. Email verification, password recovery, email changes, account deletion, admin workflows and distributed rate limiting require separate product/deployment decisions.

**Approval note:** The developer explicitly approved the Phase 3 implementation defaults and instructed the work to proceed. This does not claim that the project head or academic department approved the overall Phase 1 scope.

## ADR-016 — Establish the Phase 4 frontend application shell

**Status:** Adopted for Phase 4 implementation; formal Phase 1 stakeholder sign-off remains pending
**Date:** 1 December 2026

**Decision:** Keep the existing React 19 + Vite application. Use React Router v7 for guest-only and authenticated route boundaries. Centralize session state in a React Context provider; keep the short-lived access token in React memory and rely on the existing HttpOnly refresh cookie for restoration/rotation. Build reusable interface primitives with the existing Tailwind CSS 4 setup and project CSS; do not add a component library.

**Implementation details:** Deduplicate in-flight refresh requests because refresh tokens rotate on use and React Strict Mode may replay mount effects during development. Keep the API client responsible for JSON envelopes, credentials, bearer headers, and normalized request errors. Use placeholder/empty states for analytics, content planning, and chat until their implementation phases deliver real data and workflows.

**Rationale:** This is the smallest architectural extension of the Phase 3 React/Vite app and preserves the established memory-only access-token security model. A shared route/layout boundary gives both product modules one consistent shell without choosing a new frontend framework or creating speculative feature APIs.

**Approval note:** The developer explicitly approved these Phase 4 defaults before implementation. This does not claim department or project-head approval of the overall Phase 1 scope.

## ADR-017 — Implement persistent direct and group messaging

**Status:** Provisional implementation baseline; formal Phase 1 project-head/department sign-off remains pending.

**Date:** 1 December 2026

**Decision:** Use PostgreSQL/Drizzle for durable conversations, active membership and immutable text messages. A direct conversation is unique per sorted pair of user UUIDs. A group creator is the owner; only the owner can add/remove members or transfer ownership; ordinary members can leave; an owner must transfer ownership before leaving. Direct conversations remain persistent for both participants. A conversation send is accepted only from an active member and is committed before the Socket.IO acknowledgement or broadcast. Use a UUID `clientMessageId` unique per sender for retries. REST owns conversation management and cursor-paginated history; Socket.IO owns message send and `message:new` delivery. History defaults to 50 rows and caps at 100. Phase 5 text is limited to 5,000 characters. Socket message sends are limited to 60 attempts per user per minute per API process.

**Authorization and concurrency:** Resolve the actor from the authenticated API/socket identity, never a client-supplied sender ID. Every history/send/join/membership operation rechecks current membership. Socket.IO revalidates the opaque access token against the session table on each chat event, so expiry, rotation or revocation invalidates an already-open socket. Send and group membership operations lock the conversation first to serialize access changes and message persistence. Fan-out uses server-managed user rooms and only active recipient IDs, rather than allowing clients to join arbitrary conversation rooms.

**Deferred:** No E2EE, media, edits, deletes, presence, typing, delivered/read receipts, unread counts or message notifications in Phase 5. The socket limiter is process-local and is not a distributed production quota. D-12 data retention/account deletion remains pending; no deletion route or automatic retention job is implemented.

**Rationale:** This extends the existing Hono, PostgreSQL/Drizzle, authenticated Socket.IO and React/Vite architecture without a new service or client storage mechanism. Database uniqueness, transaction ordering and user-scoped fan-out provide explicit protections for concurrent creation, retries and membership revocation.

**Verification:** Isolated PostgreSQL migration, 31 API/database tests, two independently authenticated Socket.IO clients, workspace type-check/build and live API readiness passed in `scripts/test-phase-5.sh`. Browser-driven chat UI E2E/screenshot evidence remains pending.

## ADR-018 — Define chat collaboration, presence and receipt semantics

**Status:** Provisional implementation baseline; formal Phase 1 project-head/department sign-off remains pending.

**Date:** 1 December 2026

**Decision:** Add durable per-recipient message receipts in PostgreSQL and derive unread counts from rows whose `read_at IS NULL`. A delivered receipt is recorded only after the recipient client explicitly acknowledges receiving the message; server fan-out is not itself treated as delivery. A read receipt advances through a message UUID selected by the recipient, after verifying active conversation membership and that the selected message belongs to that conversation. Sender messages do not create self-receipts.

Presence is visible only to users who share an active conversation. An account is online while at least one authenticated Socket.IO connection is connected to the current API process; multiple tabs/devices are tracked independently. Typing is ephemeral, aggregated per user/conversation and expires after 3.5 seconds. Message sends remain limited to 60 attempts per user per minute per API process; typing start is limited to 30 per user per 10 seconds per API process.

**Concurrency:** Receipt reads/writes, message sends and membership changes serialize on the conversation row before locking the active membership. Receipt rows have a unique message/recipient index. Unread count is calculated from the receipt source of truth rather than maintained as a second counter.

**UI/notifications:** Expose online state, typing state, per-message sent/delivered/read status, unread badges and live last-message previews. Do not add a separate notification inbox or external push/email service in this release.

**Security boundary:** All chat events revalidate the access token/session family and active membership. A session that no longer verifies is rejected and the connected socket is disconnected. Presence/typing/rate-limit state is process-local; multi-node deployment needs a shared adapter/store. No application-layer message encryption or E2EE is implemented or claimed. Production TLS/WSS, Secure cookie, HSTS, CSP and database/backup encryption at rest remain unverified (D-11). Data retention/deletion remains pending (D-12).

**Rationale:** Explicit receipt rows provide auditable per-recipient delivery/read state while a derived count avoids denormalized counter drift. The presence model supports multiple tabs without reporting offline too early and makes its single-process limitation explicit.

**Verification:** Phase 6 integration tests cover multiple authenticated sockets for one user, online/offline transitions, typing start/stop/expiry, persisted delivery/read receipts, unread count transitions, unauthorized actions and existing Phase 5 authorization/idempotency. Browser UI E2E, load testing, multi-node behavior and production deployment security remain outside the verified scope.

### ADR-018 — Phase 7 mock-first social provider boundary (2026-12-01)

Use a provider-independent internal adapter and deterministic mock provider until live platform permissions and OAuth setup can be verified. Store only account metadata and scope declarations in this phase; no provider secrets or tokens are stored. Capability flags explicitly disable live publishing and refresh. The mock identity provider is a test fixture, not a claim of real platform linkage.

### ADR-019 — Phase 8 analytics use point-in-time normalized mock snapshots (2026-12-01)

Analytics aggregates normalized metrics from connected mock accounts. Audience combines followers/subscribers; average engagement rate includes only accounts reporting that metric; content count combines reported posts/videos. Single snapshots do not support growth or trends, so no historical comparisons are fabricated.

### ADR-020 — Text-first content drafts and calendar (2026-12-01)

Phase 9 introduces owner-scoped posts with title/body, JSON account targets, `draft` and `planned` statuses, UTC planned instants and an IANA timezone identifier. A planner date is organization/editorial planning only; it is not an automatic publishing queue. API authorization requires currently connected accounts owned by the caller. Posts may include optional external image URL references. Uploads and media/object storage remain excluded. Automated publishing, worker/retry/idempotency and provider-specific scheduling behavior are deferred to Phase 10.

### ADR-021 — PostgreSQL-backed mock publishing queue (2026-12-01)

Phase 10 uses PostgreSQL persistent jobs and attempts as the queue and execution ledger, with locking and idempotency safeguards to avoid duplicate processing, plus retry/backoff, terminal failures and manual retry. The provider is mock-only; the queue architecture is intended to remain provider-neutral. Live social publishing and deployment operations are deferred.

### ADR-022 — Provider-specific live integration gating (2026-12-01)

Phase 11 implementation is provider-specific and requires a selected platform, developer app, authorized account, scopes, and credentials. Until those inputs exist, maintain the mock adapter and document preflight/security requirements instead of implementing speculative provider endpoints or claiming live functionality.

### ADR-023 — Provider-neutral OAuth/token security primitives

**Status:** Adopted as reusable primitives; provider wiring deferred.

**Date:** 10 December 2026

**Decision:** Keep AES-256-GCM token-vault and OAuth-state digest helpers as isolated, tested utilities. Do not build OAuth callback/state persistence or token storage for the current release because no social provider is selected or authorized. Password recovery is a separate application-authentication workflow and does not use OAuth.

**Rationale:** A mock-only social release does not need provider credentials or token lifecycle code. Implementing a speculative callback would create security-sensitive surface without a concrete provider contract.

**Release scope decision:** The current release retains deterministic mock social accounts, mock metrics and mock publishing. Live social integrations, OAuth and live publishing are explicitly out of scope. Reconsider only in a future phase after provider selection, credentials, scopes and test-account authorization are obtained.

## ADR-011 — Nexus-owned content with optional external image URLs

**Decision (1 December 2026):** Posts and messages are authored and persisted within Nexus. Text is primary; posts and messages may carry one optional external HTTP(S) image URL. Messages may be text-only, image-link-only or both. Nexus stores the URL, not the binary image. No uploads, image proxy, transformation or dedicated media storage.

**Rationale:** Provide basic image-link support without introducing media storage infrastructure. Preview loading is best-effort and remote links are not guaranteed to remain available or safe. Provider publishing may impose additional constraints; this does not enable live publishing.

## ADR-012 — Nexus-owned posting and messaging are core; social providers are optional adapters

**Decision (1 December 2026):** Nexus owns and persists its post and message system. Posts and messages are text-first and may reference external images by URL. Provider integrations are separate optional adapters and are not prerequisites for creating, storing, planning, or messaging within Nexus. Live social-platform publishing remains deferred until the core product has browser E2E coverage and a provider is deliberately selected.

**Rationale:** The application's primary value is its own unified workspace and collaboration system, not merely a wrapper around provider APIs.

## ADR-024 — Defer live social integrations for the current release (recommendation)

**Status:** Pending product-owner confirmation
**Date:** 10 December 2026

**Recommendation:** Keep the deterministic mock provider for the current release and do not implement live social-provider OAuth, metrics or publishing until a provider is selected and authorized test access is available.

**Rationale:** No platform, developer app, authorized account, credentials, scopes or redirect requirements have been selected. A provider-specific integration implemented without these inputs would be speculative and would leave token expiry, refresh, revocation, key rotation, quotas and publishing semantics unverified. The Nexus-owned content, planning and collaboration workflows are independently usable and browser-verified.

**Revisit when:** The product owner selects a provider and supplies developer-app approval, supported account types, an authorized test account, API scopes, exact redirect URI requirements, credential handling and acceptance criteria. The recommendation does not claim that live integrations are impossible; it defers them from this release.

### ADR-025 — Vercel for the Nexus frontend; backend topology remains open

**Status:** Adopted for frontend only; API/worker/database hosting pending
**Date:** 10 December 2026

**Decision:** Use the existing Vercel Hobby team for the Vite frontend. The nexus-web project is linked to ItsPinion/Nexus, uses apps/web as its root directory, has monorepo source access enabled, runs Node.js 22.x for builds, and uses an SPA rewrite for React Router. Do not create a deployment until the GitHub production branch includes the latest verified Phase 12 commits and the production API origin is configured.

**Backend constraint:** The current Node process owns Hono HTTP routes, Socket.IO, a 10-second publishing worker timer, and process-local presence/typing/rate-limit state. Vercel WebSocket support is available, but a Vercel Functions migration still requires a deliberate realtime/shared-state and worker execution design. The current process is not to be treated as a drop-in serverless deployment.

**Rationale:** The frontend is a static Vite SPA and fits Vercel directly. Keeping the backend topology undecided avoids breaking persistent publishing jobs, chat presence or rate limits in pursuit of a single-provider deployment.

**Revisit when:** A persistent API/worker provider is selected, or a tested Vercel Functions architecture is designed with the required shared state, worker trigger, reconnect behavior and database connection management.

### ADR-026 — Initial student-budget deployment proposal

**Status:** Superseded by ADR-027 for database selection; API/worker hosting remains a separate open decision
**Date:** 10 December 2026

**Decision:** The initial proposal combined Vercel Hobby, Azure Container Apps, Neon PostgreSQL and a .tech domain. Its Azure-specific compute topology is retained as one candidate only; Neon does not depend on Azure.

**Implementation retained:** The API supports PUBLISHING_WORKER_ENABLED=false; pnpm start:worker runs a one-shot batch; and the Docker image has passed local build and smoke checks.

**Reason for supersession:** Database provider/ORM configuration can be completed independently of API and worker hosting. Do not activate Azure solely to provision or operate the PostgreSQL database.

**Revisit when:** A backend host is selected and its cost, WebSocket behavior, state coordination and scheduled-worker support are verified.

### ADR-027 — Use Neon PostgreSQL with Drizzle ORM

**Status:** Adopted and provisioned; live database connectivity verified
**Date:** 10 December 2026

**Decision:** Use Neon PostgreSQL as the hosted application database and retain Drizzle ORM as the only schema/query/migration layer. The existing packages/db schema and migration history remain canonical. Runtime services connect through Neon’s pooled endpoint using the existing postgres.js Drizzle driver with named prepared statements disabled and a conservative per-process pool. Drizzle Kit migrations use a separate direct (non-pooled) endpoint via MIGRATION_DATABASE_URL; when unset, local development falls back to DATABASE_URL.

**Rationale:** The application already uses PostgreSQL-specific schema features, Drizzle queries, transactions and generated SQL migrations. Neon is compatible with PostgreSQL and Drizzle’s Postgres.js driver, so changing database vendors does not require rewriting the data model or application queries. Separate pooled runtime and direct migration URLs keep application connections efficient while reserving schema changes for a direct migration connection.

**Security and operations:** Keep database URLs server-side only. The pooled runtime URL belongs in the API/worker environment; the direct migration URL belongs only in the migration environment. Neither value may use a VITE_ prefix or be committed. Run reviewed, additive Drizzle migrations before deploying code that depends on them. Never run db:reset or destructive seed scripts against production.

**Provisioning record (10 December 2026):** Created project nexus (patient-grass-21857425) in aws-ap-southeast-1, PostgreSQL 17, default branch main, database nexus. Added nexus_app read/write role scoped to public; owner role nexus_owner is reserved for migrations. All ten Drizzle migrations applied. Local API readiness returned HTTP 200 using the pooled runtime URL. The pooled and direct URLs are kept in ignored mode-0600 files and are not stored in Git or documentation.

**Hosting boundary:** Neon replaces the hosted PostgreSQL requirement; it does not host the Hono/Socket.IO API or scheduled publisher. Select and validate those compute targets independently. Azure Container Apps is optional, not a prerequisite for Neon.

**Revisit when:** Neon usage exceeds its selected plan, the backend runtime requires a different connection driver, or the chosen hosting platform imposes a serverless-specific database access model.

### ADR-028 — Delegate application authentication to Clerk

**Status:** Adopted; local implementation and migration verified, production configuration pending
**Date:** 17 December 2026

**Decision:** Use Clerk as the identity provider for Nexus sign-up, sign-in, account recovery and browser session lifecycle. The Vite/React frontend uses @clerk/react; the Hono API verifies Clerk session tokens with @clerk/backend; Socket.IO authenticates the same Clerk identity at connection time. Nexus remains authoritative for application-owned UUID user IDs, roles, profiles, content, social-account ownership, conversations and messages.

**Data migration:** Add a nullable unique users.clerk_user_id while retaining every existing Nexus users.id and role. Link a Clerk user to an existing Nexus row only when its primary email is verified and exactly matches the existing normalized email. New Clerk identities receive a new Nexus user row. Remove the Nexus password hash and the custom sessions and password_reset_tokens tables. Migration 0011_clerk_auth records this transition.

**Security boundary:** Clerk session tokens are JWTs issued and signed by Clerk; Nexus does not issue its own JWTs or manage refresh-token rotation. The API verifies signature, expiry, subject, session ID and authorized party before attaching the corresponding Nexus user. An unverified email cannot claim an existing Nexus account, and an email already linked to a different Clerk identity cannot be claimed again.

**Rationale:** Delegate credentials, MFA-capable identity flows, account recovery and session lifecycle to a dedicated identity provider, while keeping all product data and authorization policy inside Nexus.

**Cutover requirements:** Configure Clerk keys in local and Vercel environments, set the exact frontend origin as the API authorized party, configure Clerk allowed origins/redirect URLs, provision verified test accounts, and complete authenticated browser tests before production deployment. Existing users must sign in or create a Clerk identity using the same verified email to preserve their existing Nexus account mapping.
