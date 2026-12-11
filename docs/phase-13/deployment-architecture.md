# Phase 13 — Deployment architecture and current status

**Updated:** 11 December 2026
**Status:** In progress — Neon provisioned and migrated; separate Vercel frontend and API projects configured; HTTP, Socket.IO and worker deployment paths are implemented locally. No production deployment has been created yet.

## Vercel frontend project

- Project: nexus-web, on the existing Hobby team.
- Git source: ItsPinion/Nexus, production branch main.
- Root directory: apps/web; Vite; Node.js 22.x.
- Monorepo source access is enabled.
- Verified domain: https://nexus-web-green.vercel.app.
- apps/web/vercel.json proxies /api/* to the API project and rewrites other client-side routes to /index.html.
- VITE_SOCKET_URL points to the API domain for the dedicated Socket.IO function.
- Preview deployments require SSO; production is public and uses Nexus authentication.
- The project has no deployment yet. VITE_API_URL is intentionally unset because HTTP requests use the same-origin /api proxy.

## Vercel API project

- Project: nexus-api, linked to ItsPinion/Nexus and the production branch main.
- Root directory: apps/api, with monorepo source files outside the root enabled.
- Framework: Hono; Node.js 22.x.
- Verified domain: https://nexus-api-vert.vercel.app.
- server.ts exports the Hono app for HTTP routes. api/socket-io.ts exports a separate Socket.IO HTTP server at /api/socket-io/socket.io.
- Existing production/preview/development environment variables: DATABASE_URL (Neon pooled runtime endpoint), DATABASE_URL_DIRECT (Neon direct endpoint for LISTEN/NOTIFY), WEB_ORIGIN (the exact frontend domain).
- WORKER_SECRET and Resend mail credentials are not configured yet. No deployment exists.

The projects were created without initial deployments. GitHub main still needs the current local Phase 13 changes pushed before the first deployment.

## Local verification already completed

- Frontend build passed.
- API type-check passed.
- Phase 10 integration harness passed: 22/22 gates and 40/40 API/database tests.
- API Docker image built successfully.
- Container liveness returned HTTP 200 from /health using a placeholder PostgreSQL URL; this did not verify database readiness.
- One-shot publishing worker ran against a disposable PostgreSQL 17 database, processed zero due jobs and exited cleanly.
- Formatting and whitespace checks passed for the earlier deployment changes.

The container image is local only and has not been pushed to a registry.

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

1. Hono HTTP routes are exported from apps/api/server.ts.
2. Socket.IO is exported as a dedicated Node.js function from apps/api/api/socket-io.ts. The client uses the exact /api/socket-io/socket.io path and WebSocket transport. Hobby functions have a 300-second maximum invocation duration, so the client reconnects indefinitely and reloads conversations and selected history after every connection.
3. Scheduled publishing is triggered by .github/workflows/nexus-publishing-worker.yml every five minutes. The workflow calls the authenticated POST /internal/publishing endpoint and can also be run manually. It requires the same WORKER_SECRET in Vercel and GitHub Actions.

The Socket.IO Postgres adapter uses Neon LISTEN/NOTIFY and the direct DATABASE_URL_DIRECT connection as the restricted nexus_app role, so room broadcasts and presence membership can be observed across separate function instances. It does not use the nexus_owner migration credential. The adapter's payload table is migration 0010_socket_io_attachments. Standard API database queries continue to use the pooled DATABASE_URL. The frontend sends HTTP traffic through a same-origin Vercel rewrite, preserving refresh-cookie behavior, while WebSocket traffic connects directly to the backend domain with credentialed CORS. The root pnpm.onlyBuiltDependencies allowlist includes argon2 and esbuild because their trusted install scripts are required by the native password-hashing binding and build tooling in Vercel's pnpm 10 environment.

This architecture removes the requirement to provision a separate Azure/container host for the current Hono, Socket.IO and scheduled-worker workload. Process-local typing-expiry and rate-limit maps are still instance-local; they are not distributed coordination mechanisms and should be moved to shared state before treating the system as high-scale production infrastructure. The scheduled GitHub Actions event is a best-effort trigger and may be delayed during GitHub load; it is not a precision scheduler. See [Vercel's WebSocket documentation](https://vercel.com/docs/functions/websockets) and [GitHub's scheduled-workflow documentation](https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#schedule).

## Domain and cookie topology

The current HTTP API path is same-origin: the browser calls https://nexus-web-green.vercel.app/api/* and Vercel rewrites those requests to the API project. This avoids cross-origin refresh-cookie requests. The refresh cookie remains HttpOnly, Secure in production and SameSite=Lax; its actual set/refresh/logout lifecycle still needs a deployed browser test.

Socket.IO connects directly to https://nexus-api-vert.vercel.app using the access token in the Socket.IO handshake, the explicit /api/socket-io/socket.io path and an exact WEB_ORIGIN CORS allowlist. No refresh cookie is sent over the WebSocket connection.

The current verified Vercel domains are sufficient for the first deployment. A custom domain can be configured later; if the public frontend/API origins change, update WEB_ORIGIN and VITE_SOCKET_URL together.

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

## Current blockers

- The two Vercel projects are configured and their production environment variables are present, but neither project has a deployment yet.
- WORKER_SECRET must be added to the Vercel API production environment and mirrored as the GitHub Actions secret NEXUS_WORKER_SECRET. Until then, the workflow deliberately skips scheduled processing.
- RESEND_API_KEY and MAIL_FROM must be set for a verified Resend sender before production password-reset emails can be delivered.
- GitHub main is two commits behind local main (f3c0c70 and c1a7891); Phase 13 code and documentation changes remain uncommitted.
- Existing untracked files a and test.py are pre-existing and intentionally untouched.

Do not deploy the older GitHub main revision. Push the reviewed local changes only after the worker-secret and email-delivery decisions are resolved, then verify deployments from the resulting commit SHA.

## Release gates still open

- [x] Create the Neon project and configure pooled runtime/direct adapter connections.
- [x] Apply the 11 Drizzle migrations, including the Socket.IO adapter attachment table.
- [x] Configure the two Vercel projects, their monorepo roots, domains, runtime settings and frontend API/WebSocket routing.
- [x] Implement the Vercel Hono entrypoint, Socket.IO function, cross-instance PostgreSQL adapter and authenticated publishing trigger.
- [x] Complete full integration verification against a fresh isolated local PostgreSQL database (22/22 gates, 46/46 tests).
- [ ] Configure WORKER_SECRET in Vercel and NEXUS_WORKER_SECRET in GitHub Actions.
- [ ] Configure a verified Resend sender for password-reset delivery.
- [ ] Push the reviewed repository changes and deploy the frontend/API projects.
- [ ] Browser-test registration/login, refresh-cookie rotation, chat WebSocket reconnect, scheduled publishing and password-reset email against deployed services.
- [ ] Complete backup/restore rehearsal, rollback runbook, final demo evidence and internship report.
