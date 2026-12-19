# Phase 13 — Deployment architecture and current status

**Updated:** 19 December 2026  
**Repository:** `ItsPinion/Nexus`, branch `main`  
**Current status (19 December 2026):** Web and API are deployed on Vercel and Neon readiness passes. The Vercel Production-target environments now use matching Clerk Development credentials for the hosted demo. Both were redeployed from `main` commit `335070b`; public routes and API/Neon readiness pass. An authenticated hosted browser journey is still pending. This setup is a demo/test environment, not Clerk Production. See [hosted demo verification](../evidence/phase-13-hosted-demo-check-2026-12-19.md) and [current status](current-production-status-2026-12-19.md).

## 1. Production resources

| Component | Resource | Configuration |
| --- | --- | --- |
| Web | `nexus-web` — https://nexus-web-green.vercel.app | Vite/React SPA, root `apps/web`, Node.js 22 |
| API | `nexus-api` — https://nexus-api-vert.vercel.app | Hono HTTP API and Socket.IO function, root `apps/api`, Node.js 22 |
| Database | Neon project `nexus`, PostgreSQL 17, Singapore | Drizzle ORM; one `main` branch and database `nexus` |
| Worker trigger | GitHub Actions `.github/workflows/nexus-publishing-worker.yml` | Authenticated five-minute trigger to the API publishing endpoint |

The latest reviewed Production deployments were built from `main` commit `2006eba0b1d36336347aa0f4a7fa8fac7177c30d`:

- Web: `dpl_AfirkjRFmQorTbxhH3E11ajxrFXw`, Production alias `nexus-web-green.vercel.app`.
- API: `dpl_83XjTpi2B9pzPis5GPXNyibkPtvP`, Production alias `nexus-api-vert.vercel.app`.

The deployment records were READY. Subsequent commits in this documentation update do not change application source.

## 2. HTTP and realtime routing

The browser sends HTTP API requests to the web origin:

`https://nexus-web-green.vercel.app/api/*`

The web project's `apps/web/vercel.json` rewrites this prefix to:

`https://nexus-api-vert.vercel.app/api/*`

The frontend `VITE_API_URL` is intentionally empty in Production so requests stay same-origin. Keep it empty unless the cookie and origin model is deliberately redesigned and tested.

Socket.IO connects directly to `https://nexus-api-vert.vercel.app/api/socket-io` using the Clerk session token in its handshake and the configured exact `WEB_ORIGIN`. The direct API origin is used for Socket.IO only; do not use it as the browser HTTP base.

Unauthenticated `GET /api/v1/users/me` through the web rewrite returns HTTP 401 `UNAUTHENTICATED`. That is expected and proves the request reaches Hono. It is not evidence of an authenticated Clerk flow.

## 3. Database and migrations

The API uses the Neon pooled runtime endpoint through `DATABASE_URL`. The Socket.IO Postgres adapter uses `DATABASE_URL_DIRECT` with the restricted runtime role for LISTEN/NOTIFY. Drizzle migrations use `MIGRATION_DATABASE_URL` with the separate owner role from a trusted migration environment. No connection string belongs in the frontend project or documentation.

Migration `0011_clerk_auth` is applied and journaled in Production. It adds nullable unique `users.clerk_user_id` and relaxes the `password_hash` NOT NULL constraint for new Clerk-provisioned users. It preserves existing users, password hashes, legacy sessions and the password-reset-token table.

The last read-only Production aggregate query returned six user rows, zero Clerk-linked rows, six rows awaiting Clerk linking, six preserved password hashes, twelve legacy session rows and zero password-reset-token rows. Do not reset, seed or clean up Production data during routine release work. Synthetic test identities remain pending explicit owner approval for deletion.

## 4. Clerk configuration and hosted demo mode

The web uses `VITE_CLERK_PUBLISHABLE_KEY`. The API uses `CLERK_PUBLISHABLE_KEY` and server-side `CLERK_SECRET_KEY`. All three values must come from the same Clerk instance and environment. Never expose `CLERK_SECRET_KEY` in the web project or a `VITE_*` variable.

**Current hosted demo configuration (19 December 2026):**

- Vercel web Production `VITE_CLERK_PUBLISHABLE_KEY` is a Clerk Development `pk_test_` key.
- Vercel API Production `CLERK_PUBLISHABLE_KEY` is the matching Development `pk_test_` key.
- Vercel API Production `CLERK_SECRET_KEY` is the corresponding Development `sk_test_` key.
- The public publishable key embeds Frontend API host `main-sawfly-3461.clerk.accounts.dev`.
- Vercel web `VITE_API_URL` is blank; HTTP requests use the same-origin proxy.
- Vercel web `VITE_SOCKET_URL` is `https://nexus-api-vert.vercel.app`.
- Vercel API `WEB_ORIGIN` is `https://nexus-web-green.vercel.app`.

The web key was corrected from the previous live key to the Development key already configured on the API. Both projects were redeployed from `main` commit `335070b61c7c9250cfbec0c5c53a1cb1273663d8` and reached READY. See [hosted demo verification](../evidence/phase-13-hosted-demo-check-2026-12-19.md).

This allows the app to run on the Vercel-managed `*.vercel.app` domains without buying a custom domain. It is a hosted demonstration/test configuration only. Clerk states that Development instances have a relaxed security posture and are not suitable for production workloads. Do not use this setup with real production users or call it Clerk Production.

For a later Clerk Production rollout, obtain a domain the owner controls, configure the Clerk DNS records, use the matching `pk_live_` and `sk_live_` credentials in the web/API projects, redeploy and complete authenticated browser verification. Official references:

- https://clerk.com/docs/guides/development/deployment/production
- https://clerk.com/docs/guides/development/deployment/vercel
- https://clerk.com/docs/guides/development/managing-environments

**Remaining verification:** HTTP smoke checks and bundle inspection passed, but a signed-in browser flow has not yet been run against the hosted Vercel demo. Verify sign-in, verified-primary-email linking, profile update/reload, session restoration/logout, authenticated REST and Socket.IO/chat before treating the hosted demo auth journey as verified.

## 5. Worker and email

The scheduled workflow calls authenticated `POST /internal/publishing`. Manual run #23 returned HTTP 200 with `processed: 0`, verifying endpoint invocation/authentication but not a nonzero scheduled processing result. A separate controlled mock due-job run completed successfully with one persisted successful attempt.

Clerk handles sign-up verification and authentication-related recovery email. Nexus does not need `RESEND_API_KEY` or `MAIL_FROM` for Clerk auth flows. Resend may be added only for separate non-authentication transactional email.

No live social-provider OAuth, live provider metrics or real social publishing is claimed. Current social accounts, metrics and publishing remain deterministic mock features.

## 6. Recovery and accepted risks

The project owner waived a separately managed backup/restore workflow. This is an accepted operational risk; no independent retained backup is claimed. Neon Free's short point-in-time history is not a full disaster-recovery guarantee. Vercel code rollback does not reverse database changes.

Migration 0011 is additive and retains legacy auth data. Any later destructive data/schema cleanup must be a separate reviewed and explicitly approved change.

Presence, typing and the initial rate-limit state are process-local. Multi-replica shared coordination and production-scale load guarantees are not claimed.

## 7. Current release gates

- [x] Merge Clerk migration and Phase 1/Phase 13 documentation PRs into `main`.
- [x] Apply migration 0011 and verify that legacy auth data remains preserved.
- [x] Deploy web and API to Vercel Production; verify both deployment records reach READY.
- [x] Verify web root/login routes, API liveness/readiness and same-origin unauthenticated API routing.
- [x] Synchronize worker secrets and verify a controlled mock due-job processing outcome.
- [ ] Provide a supported Clerk Production domain and configure Clerk DNS, or keep Production Clerk authentication explicitly blocked.
- [ ] Capture a successful Production Clerk initialization and authenticated `/api/v1/users/me` request.
- [ ] Verify existing Nexus account linking by verified primary email, profile persistence, session restoration/logout, authenticated REST and Socket.IO/chat.
- [ ] Capture sanitized final walkthrough evidence.
- [ ] Complete the academic report after obtaining the official department template and requirements.

Phase 1 also remains in progress until external department/project-head approvals and official report inputs are recorded.

## 9. Vercel routing and function implementation

The current monorepo deployment is implemented as two Vercel projects with separate roots:

- Web project: `nexus-web`, root `apps/web`, Vite/React SPA, Node.js 22.
- API project: `nexus-api`, root `apps/api`, Hono HTTP function and dedicated Socket.IO function, Node.js 22.

The routing configuration is source-controlled:

- `apps/web/vercel.json` rewrites the web origin's `/api/:path*` to the API origin's matching `/api/:path*`, then sends other SPA routes to `/index.html`.
- `apps/api/vercel.json` rewrites `/api/v1/:path*` to Hono's `/v1/:path*`. This avoids the Vercel reserved `/api/*` function namespace when serving versioned Hono API routes.
- API functions include compiled `@nexus/db` and `@nexus/shared` workspace artifacts. The API source entry point is `apps/api/src/server.ts`.
- Socket.IO is deployed separately from `apps/api/api/socket-io.ts`, at `/api/socket-io`, using WebSocket transport and the exact `WEB_ORIGIN` allowlist.

The browser's HTTP API base remains empty in the web Production environment. This is intentional: HTTP requests use the same-origin web proxy. The direct API origin is only used for Socket.IO. Do not point `VITE_API_URL` at the separate API domain without redesigning and testing the browser-origin/session model.

## 10. Neon connection roles and pool budgets

The current implementation uses three distinct database connection purposes:

| Purpose | Variable | Endpoint / role | Runtime behavior |
| --- | --- | --- | --- |
| Normal API queries | `DATABASE_URL` | Neon pooled endpoint, restricted `nexus_app` role | Postgres.js/Drizzle, `prepare: false`, max 5 connections per process |
| Socket.IO Postgres adapter | `DATABASE_URL_DIRECT` | Direct endpoint, restricted `nexus_app` role | PostgreSQL LISTEN/NOTIFY, max 2 connections in the adapter pool |
| Schema migrations | `MIGRATION_DATABASE_URL` | Direct endpoint, `nexus_owner` role | Trusted one-off migration environment only |

The source implementation is in `packages/db/src/index.ts` and `apps/api/api/socket-io.ts`. The pooled Drizzle client disables named prepared statements to remain compatible with Neon's transaction pooling. API/worker processes and Socket.IO's adapter pool must be counted together when reviewing the database connection budget. Do not give the API's normal runtime owner-level migration privileges.

Migration commands are deliberate release steps. Review pending SQL and apply migrations once using `corepack pnpm db:migrate` with the trusted migration environment. Do not run migrations at API startup.

## 11. Publishing trigger and serverless boundaries

The GitHub Actions workflow `.github/workflows/nexus-publishing-worker.yml` triggers the authenticated `POST /internal/publishing` endpoint every five minutes and can also be dispatched manually. The worker secret must match between Vercel API `WORKER_SECRET` and GitHub Actions `NEXUS_WORKER_SECRET`.

The recorded manual run #23 returned authenticated HTTP 200 with `processed: 0`, meaning no job was due. A separate controlled mock due-job execution persisted one successful attempt. No real social provider was contacted. A scheduled GitHub Actions trigger is best-effort; it is not a precision scheduler.

The Socket.IO function configuration explicitly sets `maxDuration: 300`. The presence/typing expiry and initial rate-limit state are process-local; do not assume distributed coordination across function instances. Authenticated reconnect behavior reloads durable conversation/message state from the API.

## 12. Historical recovery verification and accepted posture

A dated Neon snapshot/restore smoke was completed on 11 December 2026: a manual snapshot of the production `main` branch was restored to an isolated, expiring Neon branch. The restored branch reached `ready` with `restore_status: restored`; its twelve application tables and Drizzle migration journal matched the production inventory. The temporary snapshot and test branch expired on 12 December 2026. Production `main` was not replaced or modified.

This is historical evidence that the restore path was exercised once. It is **not** a currently retained backup, a durable retention policy or a complete disaster-recovery/rollback rehearsal. The project owner later waived a separately managed backup/restore workflow; record that as an accepted operational risk. Vercel code rollback does not reverse database changes.

## 13. Monitoring evidence boundaries

A 30-minute Vercel runtime warning/error query after the hosted demo redeployment returned no runtime errors for either web or API project. This is a limited time-window observation, not continuous monitoring, an uptime SLA or proof that authenticated user flows work. Vercel Hobby runtime-log retention is limited; preserve meaningful release evidence in the repository rather than relying on long-term runtime log availability.
