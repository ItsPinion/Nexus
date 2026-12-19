# System Architecture — Nexus

**Architecture style:** Modular monolith in a pnpm workspace monorepo.  
**Runtime:** Node.js 22 or newer.  
**Status:** Implemented web/API application deployed on Vercel with Neon PostgreSQL. Clerk is the current identity provider. Production Clerk session restoration is blocked by the current domain configuration; see [Phase 13 Production status](phase-13/current-production-status-2026-12-19.md).

## 1. High-level components

- **Web client (`apps/web`):** React, TypeScript, Vite, Tailwind CSS, React Router, Recharts and Socket.IO client. It contains the workspace shell, Clerk sign-in/sign-up screens, profile, chat, analytics, social account and content-planner modules.
- **HTTP API (`apps/api`):** Hono on Node.js. It validates requests, enforces authentication and ownership, exposes profile/chat/content/social/publishing routes and serves health/readiness endpoints.
- **Identity provider:** Clerk. The web uses `@clerk/react`; the API validates Clerk session tokens; Socket.IO authenticates the same Clerk identity. Nexus maps Clerk identities to its own stable UUID user records.
- **Realtime transport:** Socket.IO for authenticated chat, presence, typing and delivery/read events. The Vercel deployment exposes it through a dedicated API function at `/api/socket-io`.
- **Database package (`packages/db`):** Drizzle ORM, PostgreSQL schema, migrations and pooled/direct connection configuration.
- **Shared package (`packages/shared`):** Shared Zod validation schemas and TypeScript contracts.
- **Worker trigger:** GitHub Actions calls the authenticated Hono publishing endpoint on a five-minute schedule. Publishing jobs and attempts are persisted in PostgreSQL.

## 2. Deployment topology

- **Web:** Vercel project `nexus-web`, repository root `apps/web`, Production alias https://nexus-web-green.vercel.app.
- **API:** Vercel project `nexus-api`, repository root `apps/api`, Production alias https://nexus-api-vert.vercel.app.
- **Database:** Neon PostgreSQL 17, project `nexus`, Singapore region.
- **HTTP API routing:** The browser calls the web origin's `/api/*`; `apps/web/vercel.json` rewrites that prefix to the API project. Production `VITE_API_URL` is intentionally blank to preserve same-origin HTTP requests.
- **Socket.IO routing:** The browser connects directly to the API's `/api/socket-io` path using the Clerk bearer token and exact `WEB_ORIGIN` allowlist.
- **Worker:** `.github/workflows/nexus-publishing-worker.yml` calls `POST /internal/publishing` with a shared secret.

The latest verified Production deployment pair for the reviewed application source was built from `main` commit `2006eba0b1d36336347aa0f4a7fa8fac7177c30d`. See the Phase 13 runbook for deployment and smoke-check steps.

## 3. Authentication and identity mapping

Clerk owns sign-in, sign-up, email verification, account recovery and browser session lifecycle. Nexus does not issue its own access/refresh tokens for the Clerk flow.

On a protected API request:

1. The API validates the Clerk session token.
2. The service resolves the Clerk user and requires a verified primary email for first-time mapping.
3. If a Nexus user with the matching email exists and is not already linked, the service stores the Clerk ID on that existing row and preserves its Nexus UUID, display name and role.
4. If no matching Nexus row exists, a new Nexus user profile is created.
5. Conflicting identity claims are rejected.

Migration 0011 adds nullable unique `users.clerk_user_id` and makes `password_hash` nullable for newly provisioned Clerk users. It preserves all existing users, password hashes, legacy session rows and the password-reset-token table. The legacy structures are retained; they are not the active Clerk session mechanism.

**Production limitation:** The Production publishable key currently embeds the Frontend API hostname `clerk.nexus-web-green.vercel.app`. The project owner has no custom domain or DNS control. Clerk's Production setup requires an owner-controlled domain and DNS records, so the Production browser currently remains on the session-restoration screen. Local and Preview verification must not be represented as Production authentication. Current details are in [the Production status report](phase-13/current-production-status-2026-12-19.md).

## 4. Data model and persistence

PostgreSQL is the single application database. Drizzle schema and SQL migrations are maintained under `packages/db`.

The schema includes users, conversations, conversation members, messages, per-recipient message receipts, social accounts, posts, publishing jobs/attempts and Socket.IO adapter attachments, plus the legacy session and password-reset-token tables retained through the Clerk transition.

Production migration 0011 is applied and journaled. The last read-only identity counts returned six Nexus users and zero Clerk-linked rows. No manual account linking or Production data cleanup is part of routine deployment.

## 5. Chat and realtime behavior

- Direct and group conversations persist in PostgreSQL.
- Membership and ownership checks are enforced server-side.
- A message is persisted before acknowledgement/broadcast; client-generated UUID idempotency keys prevent duplicate persistence on retry.
- Message history is loaded from the API and remains the durable source of truth after reconnect.
- Socket.IO emits authenticated message, presence, typing and receipt events.
- Delivery/read state is stored per recipient; unread counts are derived from receipt state.

Presence, typing expiry and initial rate-limiter state are process-local. They are not a distributed coordination layer; shared infrastructure is required before relying on multiple API replicas for consistent presence/rate limiting.

## 6. Social accounts, analytics and content

Social account connections and metrics use deterministic mock providers. Capability flags explicitly disable live API calls and live publishing. No live social-provider OAuth, production provider tokens or real network publishing are claimed.

Nexus owns post drafts and planned content. The content model is text-first and supports an optional external HTTP(S) image URL reference. Nexus stores the URL only; it does not upload or host binary media. Draft/planned state and calendar dates are stored in PostgreSQL with timezone information.

The publishing workflow persists jobs and attempts, claims due work safely, records outcomes, supports retry/backoff and manual retry, and is demonstrated with a mock publisher. The GitHub Actions trigger invokes the worker endpoint; this does not imply live social publication.

## 7. Environment and security boundaries

- Keep `CLERK_SECRET_KEY`, database URLs and `WORKER_SECRET` server-side.
- Only the Clerk publishable key may be exposed to the web bundle.
- Web HTTP uses the same-origin API rewrite; Socket.IO uses the direct API origin.
- Use separate Clerk Development and Production keys by environment. Development keys are for local/controlled Preview testing and are not a Production-domain workaround.
- Use the Neon pooled runtime role for regular API queries, the direct runtime role for Socket.IO LISTEN/NOTIFY, and the separate owner role only for trusted migrations.
- Never reset/seed Production. Migration 0011 was additive and retained legacy auth data.
- The project owner waived a separately managed backup/restore workflow; this remains an accepted operational risk.

The current implementation does not claim application-layer message encryption/E2EE, a formal penetration test, production-scale multi-node load certification or distributed presence/rate limiting.

## 8. Media policy and exclusions

Post/message text is persisted by Nexus. Optional external image URLs are references only. Binary uploads, image proxying, media transformation and a dedicated object-storage service are outside the current architecture.

Live social OAuth/publishing, admin console, message edit/delete, E2EE and multi-node presence/rate-limit infrastructure are not part of the current release.