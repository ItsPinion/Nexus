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

## ADR-010 — Keep the first release text-only

**Status:** Provisional
**Date:** 1 December 2026
**Decision:** The MVP accepts text-only post drafts/content. Image, video, file attachments, externally hosted media URLs, uploads and media proxies are out of scope.
**Rationale:** This matches the developer's explicit text-only preference and avoids introducing storage/security dependencies. Any later media support requires a scope change and separate review.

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
