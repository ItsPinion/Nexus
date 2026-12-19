# Phase 13 — Deployment architecture and current status

**Updated:** 18 December 2026
**Status (19 December 2026):** Clerk migration PR #1 is merged to `main` as `b445bec`; the additive Production migration 0011 is applied and recorded in Drizzle's journal. Production API and web deployments from the merged commit are both `READY` and aliases are active. API `/health` and `/health/ready`, web `/` and `/login` all returned HTTP 200; Neon readiness reports database `ok`. GitHub CI #46 and Secret Scan #107 passed after merge. The production 34/34 browser E2E run refers to the former legacy-auth flow, not Clerk. The remaining live acceptance check is a user-controlled Clerk sign-in and verified-email linking test. The project owner waived a separately managed backup workflow (accepted risk), and Clerk manages auth-related email delivery without Nexus Resend configuration. See [production smoke evidence](../evidence/phase-13-production-smoke-2026-12-18.md) and [operations runbook](operations-runbook.md).

## Vercel frontend project

- Project: nexus-web, on the existing Hobby team.
- Git source: ItsPinion/Nexus, production branch main.
- Root directory: apps/web; Vite; Node.js 22.x.
- Monorepo source access is enabled.
- Production deployment after the HTTP-base correction: READY from main commit 5394fda (deployment dpl_6pEE4V4FsErUHqqtiqzUPHGLEBkg; production alias nexus-web-green.vercel.app).
- Verified domain: https://nexus-web-green.vercel.app. Production `/` and `/login` both return HTTP 200.
- apps/web/vercel.json proxies `/api/*` to the API project and rewrites other client-side routes to `/index.html`; the `/api/v1/users/me` proxy was verified to reach Hono and return the expected unauthenticated HTTP 401.
- VITE_SOCKET_URL points to the API domain for the dedicated Socket.IO function.
- Preview deployments require SSO; production is public and uses Nexus authentication.
- Production VITE_API_URL is blank so HTTP calls use the same-origin /api rewrite to the backend. Preview builds may set it to their paired preview API hostname.

## Vercel API project

- Project: nexus-api, linked to ItsPinion/Nexus and the production branch main.
- Root directory: apps/api, with monorepo source files outside the root enabled.
- Framework: Hono; Node.js 22.x.
- Verified domain: https://nexus-api-vert.vercel.app.
- Production deployment at the 18 December audit: READY from main commit 5394fda.
- Verified domain: https://nexus-api-vert.vercel.app. `/health` and `/health/ready` return HTTP 200; readiness confirms `database: ok`.
- `server.ts` exports the Hono app. `api/socket-io.ts` exports the separate Socket.IO function at `/api/socket-io`.
- Production environment: `DATABASE_URL` (Neon pooled `nexus_app` runtime endpoint), `DATABASE_URL_DIRECT` (direct `nexus_app` endpoint for LISTEN/NOTIFY), and `WEB_ORIGIN` (exact frontend domain).
- `WORKER_SECRET` is configured in the Vercel Production environment and matches GitHub Actions `NEXUS_WORKER_SECRET`; manual worker run #23 passed on 19 December. Production Clerk key variables are present in the Vercel projects. Clerk handles authentication-related email, so `RESEND_API_KEY` and `MAIL_FROM` are not required for the Clerk release.

## Local verification already completed

- Frontend build passed.
- API type-check passed.
- Phase 10 integration harness passed on the final code: 22/22 gates and 46/46 API/database/provider/security tests.
- API Docker image built successfully.
- The final production deployment passed live `/health` and Neon-backed `/health/ready` checks (HTTP 200). The final versioned API route returns the expected HTTP 401 JSON when no bearer token is supplied.
- One-shot publishing worker ran against a disposable PostgreSQL 17 database, processed zero due jobs and exited cleanly.
- Final formatting and whitespace checks passed across all modified deployment, API, client and documentation files.

The optional Docker image remains local; the deployed runtime uses Vercel Node.js functions, so a container registry is not part of this release path.

## Database architecture: Neon PostgreSQL + Drizzle ORM

**Database provider:** Neon PostgreSQL.
**ORM and migration tool:** Drizzle ORM / Drizzle Kit.
**Canonical schema and migration history:** packages/db.

The repository already uses Drizzle for all PostgreSQL schema definitions and application queries. The Neon setup keeps the existing schema and migration history; it does not introduce a second ORM, a second database or a schema rewrite.

### Connection strategy

| Purpose             | Environment variable   | Connection type                                                           | Used by                            |
| ------------------- | ---------------------- | ------------------------------------------------------------------------- | ---------------------------------- |
| Application runtime | DATABASE_URL           | Neon pooled endpoint; hostname contains -pooler; nexus_app role           | API HTTP requests                  |
| Socket.IO adapter   | DATABASE_URL_DIRECT    | Neon direct endpoint; hostname does not contain -pooler; nexus_app role   | LISTEN/NOTIFY and adapter payloads |
| Schema migrations   | MIGRATION_DATABASE_URL | Neon direct endpoint; hostname does not contain -pooler; nexus_owner role | Drizzle Kit only                   |

- Runtime uses the existing postgres.js driver with Drizzle's postgres-js adapter.
- Runtime disables named prepared statements (prepare: false) for compatibility with transaction-mode pooling.
- The pool is capped at five connections per process by default. The API and worker are separate processes, so account for both when monitoring connection usage.
- Drizzle Kit uses MIGRATION_DATABASE_URL when present. Local development falls back to DATABASE_URL, preserving the existing localhost PostgreSQL workflow.
- Migrations are deliberate deployment steps; they do not run on API startup or per request.
- Database URLs are server-side secrets. Never use a VITE_ prefix, commit the values or configure them on the static frontend project.

Drizzle documents Postgres.js as a supported driver for serverful Node.js applications. See [Drizzle's Neon connection guide](https://orm.drizzle.team/docs/connect-neon) and [Neon's connection pooling documentation](https://neon.com/docs/connect/connection-pooling).

### Prepared locally

- The Drizzle client configures conservative pooling and disables prepared statements for the Neon pooled endpoint.
- Database environment validation checks the runtime URL and optional direct migration URL.
- Drizzle Kit selects MIGRATION_DATABASE_URL when configured.
- The DB package example documents the pooled/direct URL distinction.
- Tests cover valid pooled/direct URLs, malformed direct URLs and the local fallback when the direct URL is blank.

### Provisioned Neon project

- **Project:** nexus (patient-grass-21857425)
- **Region:** AWS Asia Pacific (Singapore), aws-ap-southeast-1
- **PostgreSQL:** 17
- **Default branch:** main (br-bold-frog-biyuuy6h)
- **Database:** nexus
- **Runtime role:** nexus_app, scoped to read/write on the nexus database's public schema.
- **Migration/owner role:** nexus_owner, used only by the Drizzle migration environment.
- **Compute:** minimum 0.25 CU, maximum 1 CU. The Free account enforces its default scale-to-zero suspend policy.
- **History retention:** 6 hours (21,600 seconds) on the current Free plan.
- **Migrations:** all 11 committed Drizzle migrations applied successfully, including 0010_socket_io_attachments.
- **Schema:** 12 application tables plus drizzle.__drizzle_migrations.
- **Local secrets:** apps/api/.env.neon and packages/db/.env.neon, both ignored by Git and created with mode 0600. The API file uses pooled and direct endpoint URLs for nexus_app; the DB migration file uses the direct nexus_owner URL for Drizzle migrations. Connection strings are intentionally not recorded in documentation.

The Production Neon schema now has 12 migration journal records, including migration 0011. A read-only post-migration check found six users, six awaiting Clerk linking, twelve legacy session rows, zero null legacy password hashes and zero password-reset-token rows. All existing user/hash/session data was retained. The Neon Free plan does not support branch protection; an attempted update returned HTTP 422. The owner explicitly declined a separately managed backup/restore workflow on 19 December; this is an accepted operational risk, not a pending release gate. Migration 0011 adds nullable `clerk_user_id` and relaxes `password_hash` to nullable without dropping any legacy auth tables or values.

See [Neon project setup](neon-setup.md) for the reproducible setup sequence. Do not create another project or rotate the credentials unless required.

## Vercel HTTP, Socket.IO and scheduled publishing architecture

Neon provides PostgreSQL; it does not run the Hono/Socket.IO API or scheduled publishing worker.

The Vercel deployment separates three execution paths inside the existing API project:

1. Hono HTTP routes are exported from `apps/api/src/server.ts`. The Vercel rewrite maps `/api/v1/*` to `/v1/*` before Vercel reserves `/api/*` for function files. The compiled `@nexus/db` and `@nexus/shared` workspace packages are included in the API functions.
2. Socket.IO is exported as a dedicated Node.js function from `apps/api/api/socket-io.ts`. The server and client both use `/api/socket-io` with WebSocket transport. The production handshake was verified to reach the socket authentication middleware; an intentionally invalid token is rejected with `UNAUTHENTICATED`. The client reconnects and reloads conversations/history after reconnecting.
3. Scheduled publishing is defined by `.github/workflows/nexus-publishing-worker.yml` every five minutes. The workflow calls authenticated `POST /internal/publishing` and can be run manually. Matching `WORKER_SECRET` (Vercel) and `NEXUS_WORKER_SECRET` (GitHub Actions) are configured. The 17 December scheduled invocation returned HTTP success with `processed: 0` and `maxJobs: 50`, confirming the authenticated endpoint path; a due-job run that produces a nonzero processed count remains a separate verification.

The Socket.IO Postgres adapter uses Neon LISTEN/NOTIFY and the direct DATABASE_URL_DIRECT connection as the restricted nexus_app role, so room broadcasts and presence membership can be observed across separate function instances. It does not use the nexus_owner migration credential. The adapter's payload table is migration 0010_socket_io_attachments. Standard API database queries continue to use the pooled DATABASE_URL. The frontend sends HTTP traffic through a same-origin Vercel rewrite, preserving refresh-cookie behavior, while WebSocket traffic connects directly to the backend domain with credentialed CORS. The root pnpm.onlyBuiltDependencies allowlist includes argon2 and esbuild because their trusted install scripts are required by the native password-hashing binding and build tooling in Vercel's pnpm 10 environment.

This architecture removes the requirement to provision a separate Azure/container host for the current Hono, Socket.IO and scheduled-worker workload. Process-local typing-expiry and rate-limit maps are still instance-local; they are not distributed coordination mechanisms and should be moved to shared state before treating the system as high-scale production infrastructure. The scheduled GitHub Actions event is a best-effort trigger and may be delayed during GitHub load; it is not a precision scheduler. See [Vercel's WebSocket documentation](https://vercel.com/docs/functions/websockets) and [GitHub's scheduled-workflow documentation](https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#schedule).

## Domain and cookie topology

The intended HTTP API path is same-origin: the browser calls https://nexus-web-green.vercel.app/api/* and Vercel rewrites those requests to the API project. The audit found Production VITE_API_URL set to the distinct API hostname, which bypassed that rewrite. The Public Suffix List lists vercel.app as a private suffix, so the web/API hosts are separate sites; the legacy refresh cookie is SameSite=Lax and is not sent on cross-site fetch requests. The Production variable was blanked and the web app redeployed on 18 December. A full browser registration/login/refresh/logout cookie lifecycle test with a real test account remains required. See the smoke audit at ../evidence/phase-13-production-smoke-2026-12-18.md.

Socket.IO connects directly to https://nexus-api-vert.vercel.app using the access token in the Socket.IO handshake, the explicit /api/socket-io path and an exact WEB_ORIGIN CORS allowlist. No refresh cookie is sent over the WebSocket connection.

The current verified Vercel domains are the active production domains. A custom domain can be configured later; if the public frontend/API origins change, update WEB_ORIGIN and VITE_SOCKET_URL together.

## Production configuration

### Frontend — Vercel

- VITE_SOCKET_URL: https://nexus-api-vert.vercel.app.
- VITE_API_URL must be blank in Production so HTTP calls use the same-origin /api rewrite to the backend. Preview builds may set it to their paired preview API hostname.
- No database URL, database password or migration URL belongs in the frontend environment.
- Verify both the external Socket.IO connection and same-origin HTTP proxy in the deployed browser.

### API and publishing worker

- DATABASE_URL: Neon pooled PostgreSQL connection string using nexus_app.
- DATABASE_URL_DIRECT: Neon direct PostgreSQL connection string using nexus_app (not nexus_owner), reserved for Socket.IO LISTEN/NOTIFY.
- API_PORT=3000: container target port if using the existing image.
- WEB_ORIGIN: exact frontend origin.
- PUBLISHING_WORKER_ENABLED=false: disable the in-process timer on the API host when using a separate scheduled worker.
- Clerk email delivery: Clerk handles sign-up verification and password-reset messages for the authentication migration. No Nexus Resend credentials are needed for those flows.
- Worker: same pooled DATABASE_URL, PUBLISHING_WORKER_MAX_JOBS (default 50), and the same image.

### Drizzle migration environment

- MIGRATION_DATABASE_URL: Neon direct (non-pooled) PostgreSQL connection string using nexus_owner.
- Run corepack pnpm db:migrate as a one-off release step after reviewing pending migration files and before deploying code that depends on them.
- Keep the direct URL out of the frontend and ordinary API runtime unless operationally required.

The application uses opaque random access/refresh tokens stored as hashes; it does not require JWT signing secrets.

## Clerk schema migration and deployment sequence

After creating the Neon project:

1. Choose a Neon region close to the eventual API runtime.
2. Put the pooled connection string in the API/worker secret configuration as DATABASE_URL.
3. Put the direct connection string in the migration environment as MIGRATION_DATABASE_URL.
4. Apply the committed Drizzle migrations to the new database. Never run reset or destructive seed scripts against production.
5. Verify /health/ready against the actual database.
6. Apply migration 0011 only after reviewing the additive SQL: it adds a nullable unique `users.clerk_user_id` column and retains `password_hash`, `sessions` and `password_reset_tokens`.
7. Deploy the Clerk application in a coordinated cutover and verify existing-user linking through verified primary email, new-user provisioning, session restoration, logout, API authorization and Socket.IO.
8. Keep the legacy auth columns/tables during the initial rollout. Do not perform legacy-data cleanup as part of this cutover.

Use /health (not /health/ready) for frequent liveness probes so they do not continuously wake a scale-to-zero database. Use /health/ready for deliberate deployment verification and monitoring at an appropriate cadence.

## Current blockers and operational follow-up

- **Scheduled publishing endpoint is enabled and authenticated.** Matching Vercel `WORKER_SECRET` and GitHub Actions `NEXUS_WORKER_SECRET` values are configured. The 17 December scheduled run successfully called `POST /internal/publishing` and returned `processed: 0`, because no jobs were due. Still create a safe due mock job and verify that a scheduled invocation processes it, including the persisted attempt history.
- **Authentication email delivery:** Clerk is the selected auth provider and handles auth-related email. No Nexus Resend setup is required; verify Clerk's email delivery configuration and test its sign-up verification/password-reset flows.
- **Clerk Production account verification remains open.** The Clerk app is deployed and its public web/API health routes return HTTP 200. The existing-auth Production E2E passed 34/34 before cutover; Clerk-specific Preview tests passed in the isolated setup. A project-controlled mailbox is needed to finish a real Production sign-in, verified-email linking, profile persistence, logout/session restoration, API authorization and Socket.IO test.
- **Historical snapshot restore test (11 December 2026).** A manual snapshot was restored to an isolated temporary branch, which reached ready and had the expected table inventory. The snapshot and temporary branch expired on 12 December. The 18 December audit found no currently retained manual snapshot or scheduled backup.
- **Backup owner decision (19 December 2026):** the project owner declined a separately managed backup/restore workflow. No independent retained snapshot or off-site backup is claimed. This is accepted risk, not a release gate. The initial Clerk migration is additive-only; legacy auth data is preserved.
- **Final release evidence remains open.** Capture production demo evidence and finish the internship report after the authenticated browser and worker/email checks are complete.

GitHub Actions Secret Scan passed after the December 17 worker changes. A CI workflow now verifies migrations, workspace type-check/build, API/database tests and formatting on pushes and pull requests.

## Release gates

- [x] Create the Neon project and configure pooled runtime/direct adapter connections.
- [x] Apply all 11 Drizzle migrations, including the Socket.IO adapter attachment table.
- [x] Configure both Vercel projects, monorepo roots, production domains and environment variables required for API/web connectivity. On 18 December, blanked the Production web VITE_API_URL so same-origin HTTP proxying is selected; post-deploy authenticated cookie E2E remains open.
- [x] Fix Vercel serverless workspace package bundling and publish compiled DB/shared packages.
- [x] Fix Vercel `/api/v1/*` routing so requests reach Hono rather than the reserved function-file 404 handler.
- [x] Align the Socket.IO server and frontend client to the deployed `/api/socket-io` function route.
- [x] Deploy frontend and API from GitHub commit `9ace531`; both production deployments are READY.
- [x] Verify live frontend `/` and `/login`, API `/health` and Neon-backed `/health/ready`, same-origin API proxy and expected unauthenticated API response.
- [x] Verify the production Socket.IO handshake reaches authentication middleware and rejects an invalid token with `UNAUTHENTICATED`.
- [x] Complete final local integration verification: 22/22 phase gates, 46/46 tests, workspace type checks, production builds, isolated PostgreSQL migrations and clean shutdown.
- [x] Pass GitHub Secret Scan for the final commit.
- [x] Configure matching `WORKER_SECRET` (Vercel) and `NEXUS_WORKER_SECRET` (GitHub Actions); scheduled endpoint call returned HTTP success on 17 December with zero due jobs.
- [ ] Create a safe due mock publishing job and verify that a scheduled invocation processes it and records its attempt history.
- [x] Use Clerk-managed email for authentication; no Nexus Resend sender is required.
- [x] Apply the additive Clerk migration 0011 and deploy the Clerk web/API application to Production; health/readiness and web login route smoke checks returned HTTP 200.
- [ ] Verify a real Production Clerk sign-in via a project-controlled mailbox, existing-user verified-email linking, logout/session restoration, API authorization and Socket.IO.
- [x] Historical isolated snapshot/restore smoke completed on 11 December; the temporary artifacts expired on 12 December. This is historical test evidence only, not a current retained backup.
- [x] Record owner decision to waive separate backup/restore workflows; treat lack of independent backup copies as an accepted operational risk. Keep migration 0011 additive-only and preserve legacy auth data.
- [ ] Capture final production demo evidence and complete the internship report.