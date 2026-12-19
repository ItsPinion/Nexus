# Phase 13 — Deployment architecture and current status

**Updated:** 17 December 2026
**Status:** The existing Nexus application remains live on Vercel from `main`. The Clerk migration has been implemented and prepared for isolated Preview deployment, but is not yet deployed to Production. Production still uses the legacy auth schema; migration `0011_clerk_auth` has been applied only to the separate Neon `nexus_preview` database. Matching publishing-worker secrets remain configured and the scheduled GitHub Actions endpoint call was verified on 17 December 2026.

## Vercel frontend project

- Project: nexus-web, on the existing Hobby team.
- Git source: ItsPinion/Nexus, production branch main.
- Root directory: apps/web; Vite; Node.js 22.x.
- Monorepo source access is enabled.
- Production deployment: READY at commit `9ace531` (`dpl_9UnRT9hwrGfzbbRb1AMCPrDhSULU`).
- Verified domain: https://nexus-web-green.vercel.app. Production `/` and `/login` both return HTTP 200.
- apps/web/vercel.json proxies `/api/*` to the API project and rewrites other client-side routes to `/index.html`; the `/api/v1/users/me` proxy was verified to reach Hono and return the expected unauthenticated HTTP 401.
- `VITE_CLERK_PUBLISHABLE_KEY` is scoped to Production with the live Clerk instance and Preview with the Clerk test instance.
- `VITE_API_URL` and `VITE_SOCKET_URL` are configured for the production API; Preview-specific API/socket origins must be set to the corresponding branch deployment URLs before browser E2E.
- Backend secrets and database connection strings have been removed from the frontend project. Only browser-safe variables remain there.

## Vercel API project

- Project: nexus-api, linked to ItsPinion/Nexus and the production branch main.
- Root directory: apps/api, with monorepo source files outside the root enabled.
- Framework: Hono; Node.js 22.x.
- Verified domain: https://nexus-api-vert.vercel.app.
- Production deployment: READY at commit `9ace531` (`dpl_CbqSNSJpZG8wAtqLzUKpycstBB4Q`).
- Verified domain: https://nexus-api-vert.vercel.app. `/health` and `/health/ready` return HTTP 200; readiness confirms `database: ok`.
- `server.ts` exports the Hono app. `api/socket-io.ts` exports the separate Socket.IO function at `/api/socket-io`.
- Production environment: `DATABASE_URL` (Neon pooled `nexus_app` runtime endpoint), `DATABASE_URL_DIRECT` (direct `nexus_app` endpoint for LISTEN/NOTIFY), `WEB_ORIGIN`, `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY`. Production Clerk variables contain the live instance credentials.
- Preview environment: Clerk test credentials and separate `DATABASE_URL` / `DATABASE_URL_DIRECT` values for Neon database `nexus_preview`, using the restricted `nexus_preview_app` role. Preview does not inherit Production database credentials.
- The API project no longer carries frontend-only `VITE_*` variables. Migration-only database credentials are not stored as persistent Vercel runtime variables.
- `WORKER_SECRET` remains configured in the Vercel Production environment and matches GitHub Actions `NEXUS_WORKER_SECRET`. Publishing-worker variables are not required by the Clerk Preview flow.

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
- **History retention:** 6 hours on this plan.
- **Migrations:** all 11 committed Drizzle migrations applied successfully, including 0010_socket_io_attachments.
- **Schema:** 12 application tables plus drizzle.__drizzle_migrations.
- **Local secrets:** apps/api/.env.neon and packages/db/.env.neon, both ignored by Git and created with mode 0600. The API file uses pooled and direct endpoint URLs for nexus_app; the DB migration file uses the direct nexus_owner URL for Drizzle migrations. Connection strings are intentionally not recorded in documentation.

The API was started locally with DOTENV_CONFIG_PATH=.env.neon and both /health and /health/ready returned HTTP 200; readiness confirmed database connectivity through the runtime role. The additional Socket.IO attachment migration was subsequently applied to Neon.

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

The current Production HTTP API path is same-origin: the browser calls `https://nexus-web-green.vercel.app/api/*` and Vercel rewrites those requests to the API project. The legacy Production application retains its HttpOnly, Secure, SameSite=Lax refresh cookie until the Clerk cutover. The Clerk migration branch removes Nexus-owned refresh tokens, refresh endpoints and refresh-cookie rotation; Clerk manages the browser session cookie/JWT renewal and sign-out on Preview. The old Production refresh-cookie lifecycle must not be confused with the new Clerk session lifecycle. Authenticated Preview checks for Clerk session persistence/renewal and logout remain open.

Socket.IO connects directly to https://nexus-api-vert.vercel.app using the access token in the Socket.IO handshake, the explicit /api/socket-io path and an exact WEB_ORIGIN CORS allowlist. No refresh cookie is sent over the WebSocket connection.

The current verified Vercel domains are the active production domains. A custom domain can be configured later; if the public frontend/API origins change, update WEB_ORIGIN and VITE_SOCKET_URL together.

## Production configuration

### Frontend — Vercel

- VITE_SOCKET_URL: https://nexus-api-vert.vercel.app.
- VITE_API_URL is intentionally unset; HTTP calls use the same-origin /api rewrite to the backend.
- No database URL, database password or migration URL belongs in the frontend environment.
- Verify both the external Socket.IO connection and same-origin HTTP proxy in the deployed browser.

### API and publishing worker

- DATABASE_URL: Neon pooled PostgreSQL connection string using nexus_app.
- DATABASE_URL_DIRECT: Neon direct PostgreSQL connection string using nexus_app (not nexus_owner), reserved for Socket.IO LISTEN/NOTIFY.
- API_PORT=3000: container target port if using the existing image.
- WEB_ORIGIN: exact frontend origin.
- PUBLISHING_WORKER_ENABLED=false: disable the in-process timer on the API host when using a separate scheduled worker.
- RESEND_API_KEY and MAIL_FROM: verified Resend sender configuration for production password-reset email.
- Worker: same pooled DATABASE_URL, PUBLISHING_WORKER_MAX_JOBS (default 50), and the same image.

### Drizzle migration environment

- MIGRATION_DATABASE_URL: Neon direct (non-pooled) PostgreSQL connection string using nexus_owner.
- Run corepack pnpm db:migrate as a one-off release step after reviewing pending migration files and before deploying code that depends on them.
- Keep the direct URL out of the frontend and ordinary API runtime unless operationally required.

The application uses opaque random access/refresh tokens stored as hashes; it does not require JWT signing secrets.

## Migration, backup and recovery sequence

After creating the Neon project:

1. Choose a Neon region close to the eventual API runtime.
2. Put the pooled connection string in the API/worker secret configuration as DATABASE_URL.
3. Put the direct connection string in the migration environment as MIGRATION_DATABASE_URL.
4. Apply the committed Drizzle migrations to the new database. Never run reset or destructive seed scripts against production.
5. Verify /health/ready against the actual database.
6. Configure a retained backup strategy and perform a restore test into a separate database/branch.
7. Document the exact recovery and rollback procedure, including observed restore time.

Use /health (not /health/ready) for frequent liveness probes so they do not continuously wake a scale-to-zero database. Use /health/ready for deliberate deployment verification and monitoring at an appropriate cadence.

## Current blockers and operational follow-up

- **Scheduled publishing endpoint is enabled and authenticated.** Matching Vercel `WORKER_SECRET` and GitHub Actions `NEXUS_WORKER_SECRET` values are configured. The 17 December scheduled run successfully called `POST /internal/publishing` and returned `processed: 0`, because no jobs were due. Still create a safe due mock job and verify that a scheduled invocation processes it, including the persisted attempt history.
- **Clerk Preview deployments are ready for commit `273a932`.** Both `nexus-web` and `nexus-api` Vercel Preview deployments reached `READY`; GitHub's two Vercel status checks report success. Branch-scoped Preview variables are configured: `WEB_ORIGIN` on the API, and `VITE_API_URL` / `VITE_SOCKET_URL` on the web project. The API reports `/health` HTTP 200 and `/health/ready` HTTP 200 with `database: ok`; unauthenticated `/api/v1/users/me` returns the expected 401 `UNAUTHENTICATED`. The configured Preview database is Neon `nexus_preview`, whose Clerk schema, 12 migrations and `nexus_preview_app` runtime role were confirmed. Authenticated browser E2E against these deployed Preview endpoints remains open.
- **Production Clerk cutover remains pending.** Back up Production, verify a restorable snapshot, review the destructive effects of migration `0011_clerk_auth` (drops password hashes, legacy sessions and reset-token data), and coordinate user migration/maintenance. Do not apply it to Production until the cutover and rollback plan is approved.
- **Authenticated Preview browser verification remains open.** Run Clerk sign-in/sign-up with both pre-created verified test identities; verify verified-email linking, profile persistence, Clerk session restoration/renewal and sign-out, authenticated REST access, plus an actual WebSocket-only Socket.IO handshake, reconnect and message delivery/read receipts. The API Socket.IO function is configured with `transports: ["websocket"]`; the earlier polling-only HTTP probe returned `Transport unknown` and does not establish WebSocket success or failure. Production must continue using legacy authentication until an explicitly approved cutover.
- **Snapshot restore smoke test completed (11 December 2026).** Created a manual snapshot of production `main` and restored it to an isolated, expiring branch. The restored branch reached `ready` with `restore_status: restored`; its 12 application tables and Drizzle migration journal matched the production table inventory. Production `main` was not replaced or modified. The temporary snapshot and test branch expire on 12 December 2026.
- **Backup policy and rollback rehearsal remain open.** Define a durable backup/retention strategy, rehearse recovery from the selected operational backup, record observed recovery time, and validate the Vercel rollback procedure. The successful isolated snapshot test is not by itself a complete disaster-recovery plan; the current Neon plan has a short history window.
- **Final release evidence remains open.** Capture production demo evidence and finish the internship report after the authenticated browser and worker/email checks are complete.

GitHub Actions Secret Scan passed after the December 17 worker changes. A CI workflow now verifies migrations, workspace type-check/build, API/database tests and formatting on pushes and pull requests.

## Release gates

- [x] Create the Neon project and configure pooled runtime/direct adapter connections.
- [x] Apply all 11 Drizzle migrations, including the Socket.IO adapter attachment table.
- [x] Configure both Vercel projects, monorepo roots, production domains and environment variables required for API/web connectivity.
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
- [x] Publish the Clerk migration branch and verify both Vercel Preview deployments; both web and API builds are READY on commit `273a932` and their Vercel GitHub status checks succeeded.
- [x] Configure branch-scoped Preview `WEB_ORIGIN`, `VITE_API_URL` and `VITE_SOCKET_URL`; verify Neon `nexus_preview` has migration 0011, 12 total migrations and its restricted runtime role.
- [ ] Complete authenticated Clerk browser E2E against the deployed Preview, including REST, WebSocket-only Socket.IO reconnect/message delivery, Clerk session lifecycle and logout.
- [ ] Review and execute a backed-up, coordinated Production schema/auth cutover; verify legacy-user linking and rollback procedure.
- [x] Create a production snapshot and restore it into an isolated Neon branch; confirm all 12 application tables and the Drizzle journal are present without modifying production `main`.
- [ ] Define durable backup retention and complete the documented recovery plus Vercel rollback rehearsal.
- [ ] Capture final production demo evidence and complete the internship report.


## 2026-12-17 — Clerk Preview configuration staged

- Split Vercel Clerk credentials by environment: `sk_live` / `pk_live` for Production and `sk_test` / `pk_test` for Preview. The web project holds only the publishable key.
- Removed backend-only settings from `nexus-web`, including database URLs, Clerk secret, worker secret and migration connection. Removed frontend-only Vite variables and migration connection from `nexus-api`.
- Scoped Production database connections to Production and set Preview-only connections to Neon `nexus_preview`; the Preview schema has the Clerk migration applied.
- The existing Production domains, environment variables, database and deployment remain unchanged. The Clerk branch Preview origins are now known and configured: web `https://nexus-web-git-feat-clerk-auth-migration-itspinions-projects.vercel.app` and API `https://nexus-api-git-feat-clerk-auth-migration-itspinions-projects.vercel.app`. Both Preview deployments are READY on commit `273a932`. Authenticated browser E2E remains outstanding.

## Production Clerk cutover addendum — 19 December 2026

Clerk migration PR #1 was merged into `main` as `b445becad81ebd44146e1526ebc773cafdc725e7`. Production migration 0011 is applied and recorded in the Drizzle journal. It adds nullable unique `users.clerk_user_id` and relaxes the legacy `password_hash` NOT NULL constraint so new Clerk users can be provisioned. It preserves every existing hash, all six user rows, twelve legacy session rows, and the legacy password-reset-token table. Post-migration counts were six users, six awaiting Clerk linking, zero null password hashes, twelve sessions and zero reset-token rows.

Production Vercel API deployment `dpl_EbTFgkYU1vFbT2VdoeGmNDjLYoZD` and web deployment `dpl_E7ywMcxsuy8vtXxr79LsfH8hGWZL` both reached READY and have aliases `nexus-api-vert.vercel.app` and `nexus-web-green.vercel.app`. Production live smoke checks returned HTTP 200 for web / and /login, API /health and /health/ready; database readiness was ok. GitHub post-merge CI #46 and Secret Scan #107 passed.

The previous 34/34 Production browser E2E was run before Clerk cutover against the legacy auth implementation. It is not evidence of Clerk Production sign-in. A project-controlled mailbox is required to finish the real sign-in, verified-email linking, session restoration/logout, authenticated API and Socket.IO checks.

**Owner decisions:** The project owner waived a separately managed backup/restore workflow; this is an accepted risk and no independent backup copy is claimed. Clerk handles authentication-related email delivery; no Nexus Resend sender is required. Preserve legacy password hashes and tables during the initial Clerk rollout; any destructive cleanup must be a separate reviewed change.

## Production Clerk login confirmation — 19 December 2026

The project owner reported that the Production Clerk login test completed successfully after the merged deployment. This is owner-reported login smoke evidence; no independent browser trace or automated Production Clerk E2E artifact was supplied. The result closes the initial login smoke check. Verified-primary-email linking of a pre-existing Nexus account, profile persistence, logout/session restoration and authenticated API/Socket.IO behavior remain separate checks unless explicitly included in the owner-run test.
