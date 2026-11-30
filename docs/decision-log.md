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

## ADR-006 — Start social integrations with mock providers

**Status:** Provisional  
**Date:** 30 November 2026  
**Decision:** Develop the dashboard against deterministic mock provider data before relying on live X/Instagram APIs.  
**Rationale:** Real access depends on provider developer-app approval, permissions, quotas, account type, and platform rules. Revisit when actual access is available.

## ADR-007 — Defer E2EE protocol selection

**Status:** Pending  
**Date:** 30 November 2026  
**Decision:** Do not claim end-to-end encryption until a protocol, threat model, key management design, and implementation are reviewed and tested.  
**Rationale:** Encryption terminology must reflect the actual security guarantees rather than imply features that have not been built.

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
