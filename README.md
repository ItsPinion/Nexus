# Nexus

A unified workspace for social media analytics, content scheduling, and real-time team messaging.

## Application preview

The authenticated Nexus Workspace Overview:

![Nexus Workspace Overview showing the navigation sidebar and main dashboard](docs/evidence/screenshots/nexus-front-page.png)

See the [14-route UI audit](docs/ui-route-audit.md) for route-by-route findings and the complete screenshot set.
See the [remediation log](docs/route-remediation-log.md) for the step-by-step fixes, verification results and post-fix screenshots.

**Release:** **v1.0.0 — 20 December 2026.** Nexus v1.0.0 is the first consolidated release of the agreed MVP/demo scope. The web app and API are deployed on Vercel with Neon PostgreSQL. The hosted deployment uses matching Clerk Development credentials and is intended for demonstration/testing, not real production-user authentication. See the [v1.0.0 release notes](docs/release-v1.0.0.md) and [hosted deployment verification](docs/evidence/phase-13-hosted-demo-check-2026-12-19.md).

## v1.0.0 release scope

This release delivers the current MVP: Clerk-backed identity integration, Nexus profiles and roles, direct/group messaging, realtime presence and receipts, post drafts, a content planner, mock social analytics, and scheduled mock publishing. The feature and test boundaries are documented rather than implied.

The following are intentionally outside the v1.0.0 scope: Clerk Production credentials/domain, live social-provider OAuth/data/publishing, a public admin console, binary media uploads, message edit/delete, end-to-end encryption, horizontally shared presence/rate limiting, and a separately managed backup service. The hosted Vercel deployment uses Clerk Development credentials; do not use it to onboard real production users. These boundaries do not prevent the scoped MVP/demo release.

Release details and the exact verification evidence are in [docs/release-v1.0.0.md](docs/release-v1.0.0.md) and [CHANGELOG.md](CHANGELOG.md).

This is an internship project. The repository maintains a technical documentation trail under `docs/` for the eventual department project report.

## Technology stack

- **Web:** React, TypeScript, Vite, Tailwind CSS
- **API:** Hono on Node.js
- **Database:** PostgreSQL + Drizzle ORM
- **Realtime:** Socket.IO
- **Validation:** Zod
- **Charts:** Recharts
- **Tooling:** pnpm workspaces, Docker Compose

## Repository layout

```text
apps/
  web/       React application
  api/       Hono HTTP API and Socket.IO server
packages/
  db/        Drizzle schema, migrations, and database client
  shared/    Shared validation schemas and types
docs/        Project plan, decisions, logs, report notes, and evidence
scripts/     Repeatable project verification and database safety scripts
```

## Requirements

- Node.js 22 or newer
- Corepack (ships with supported Node.js releases)
- Docker Engine and Docker Compose plugin
- Git

## Local development setup

Run these commands from the repository root.

1. Install dependencies:

   ```bash
   corepack pnpm install --frozen-lockfile
   ```

2. Create app-specific local environment files once. Do not overwrite an existing local file:

   ```bash
   [ -f packages/db/.env ] || cp packages/db/.env.example packages/db/.env
   [ -f apps/api/.env ] || cp apps/api/.env.example apps/api/.env
   chmod 600 packages/db/.env apps/api/.env
   ```

   The DB package environment file supplies both Drizzle's `DATABASE_URL` and the local PostgreSQL container's `POSTGRES_*` variables. The API's `DATABASE_URL` must point to the same database. Examples contain development-only credentials; never reuse them in production or commit real `.env` files.

3. Start PostgreSQL on loopback only:

   ```bash
   docker compose --env-file packages/db/.env up -d --wait db
   ```

   Compose publishes PostgreSQL only on `127.0.0.1`. Change `POSTGRES_HOST_PORT` in `packages/db/.env` to select a different host port. The service health check uses the configured database/user values.

4. Apply the committed migrations:

   ```bash
   corepack pnpm db:migrate
   ```

   When you intentionally change a Drizzle schema, generate a new migration and commit the generated SQL and metadata:

   ```bash
   corepack pnpm db:generate
   corepack pnpm db:migrate
   ```

   Do not regenerate migrations just to start an existing checkout.

5. Configure a Clerk application before starting the authenticated frontend:

   - Enable the sign-in methods used by the project (email address and password).
   - Add `http://localhost:5173` as a development allowed origin and set sign-in/sign-up redirect URLs for the local app.
   - Copy the Clerk secret and publishable keys into `apps/api/.env` as `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY`.
   - Set `WEB_ORIGIN=http://localhost:5173` in the API environment and create `apps/web/.env` from `apps/web/.env.example`, setting `VITE_CLERK_PUBLISHABLE_KEY`.

   Keep the Clerk secret key server-side. Do not prefix it with `VITE_`.

6. Run the development seed strategy:

   ```bash
   corepack pnpm db:seed
   ```

   This command intentionally inserts no demo users or default credentials. New Nexus profiles are created on first Clerk sign-in; existing profiles are linked when the Clerk primary email is verified and matches the stored Nexus email.

7. Start the web app and API:

   ```bash
   corepack pnpm dev
   ```

   Web: http://localhost:5173

   API liveness: http://localhost:3000/health

   API readiness (includes a PostgreSQL connection check): http://localhost:3000/health/ready

## Environment configuration

The API validates `DATABASE_URL`, `API_PORT`, and `WEB_ORIGIN` with Zod before serving requests. The DB package validates the PostgreSQL URL before creating its connection pool. Clerk handles sign-in, sign-up, account recovery and session lifecycle. Configure `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY` in the API environment and `VITE_CLERK_PUBLISHABLE_KEY` in the web environment. The API verifies Clerk tokens against the exact `WEB_ORIGIN`. Never commit API keys or add the Clerk secret key to a `VITE_` variable.

Keep the API and DB `DATABASE_URL` values aligned. The DB package's `.env` is also the Compose environment source; Compose interpolates `POSTGRES_HOST_PORT` from it when using the documented `--env-file` command.

Actual local environment files are ignored by Git and should have mode `600`. The tracked `.env.example` files contain development-only values and are templates, not production secrets.

## Database reset safety

A normal `docker compose down` stops the local database but preserves its volume. Resetting the DB removes local PostgreSQL data and is destructive. The guarded command refuses to run without an exact confirmation token and refuses production markers:

```bash
NEXUS_DB_RESET_CONFIRM=DELETE_LOCAL_NEXUS_DATA corepack pnpm db:reset
```

Run this only when you intentionally want to delete the local Nexus Compose database. The reset script targets the explicitly named `nexus` Compose project; it is not part of setup or automated test cleanup.

## Useful commands

| Command                          | Purpose                                                                           |
| -------------------------------- | --------------------------------------------------------------------------------- |
| `corepack pnpm dev`              | Start web and API in development mode                                             |
| `corepack pnpm typecheck`        | Type-check workspace packages                                                     |
| `corepack pnpm build`            | Build workspace packages                                                          |
| `corepack pnpm db:generate`      | Generate Drizzle migrations from schema changes                                   |
| `corepack pnpm db:migrate`       | Apply committed/pending database migrations                                       |
| `corepack pnpm db:seed`          | Run the intentionally empty development seed strategy                             |
| `corepack pnpm db:reset`         | Guarded destructive reset of the local database volume                            |
| `corepack pnpm db:studio`        | Open Drizzle Studio                                                               |
| `corepack pnpm test:phase0`      | Run Phase 0 clean-checkout verification                                           |
| `corepack pnpm test:phase1`      | Validate Phase 1 requirements/design artifacts                                    |
| `corepack pnpm test:phase2`      | Run Phase 2 env, Compose, migration, DB, API, and lifecycle tests                 |
| `corepack pnpm test:phase3`      | Run Phase 3 auth/session/profile/Socket.IO integration tests and workspace checks |
| `corepack pnpm test:phase12`     | Run the isolated PostgreSQL-backed API load/reliability smoke test                |
| `corepack pnpm test:phase12:e2e` | Run Chromium/Firefox browser E2E, authorization and responsive viewport checks    |

The Phase 11 browser suite is also available as corepack pnpm test:phase11:e2e; its isolated database, Chromium/Firefox coverage and screenshot output are described below.

The Phase 2 and Phase 3 test runners create uniquely named temporary Compose projects, database volumes/networks, and temporary API processes. They do not stop, reset, or reuse the normal `nexus` development database. Test output is temporary by default. To archive Phase 2 evidence, run:

```bash
ARCHIVE_PHASE2_RESULTS=1 corepack pnpm test:phase2
```

Phase 3 evidence archive option:

```bash
ARCHIVE_PHASE3_RESULTS=1 corepack pnpm test:phase3
```

Phase 0 and Phase 1 evidence archive options:

```bash
ARCHIVE_PHASE0_RESULTS=1 corepack pnpm test:phase0
ARCHIVE_PHASE1_RESULTS=1 corepack pnpm test:phase1
```

The Phase 1 validator checks document coverage and consistency. It does not test runtime application behavior. Application identity is managed by Clerk: the Vite frontend uses Clerk React sign-in/sign-up components, the Hono API verifies Clerk session tokens, and Socket.IO authenticates the same Clerk identity. Nexus retains its own UUID user records, roles, profiles, posts and conversations. The application now delegates sign-in, sign-up, verification, recovery and browser session lifecycle to Clerk. Migration 0011 adds nullable unique `users.clerk_user_id` and allows a null `password_hash` for newly provisioned Clerk users; it preserves all existing password hashes, user rows, legacy sessions and the password-reset-token table. Configure matching Clerk Development keys for local development and the hosted Vercel demo as described in `apps/api/.env.example` and `apps/web/.env.example`. The Vercel Production deployment target currently uses the Clerk Development instance for demonstration only. Do not use it with real production users. A Clerk Production instance requires a domain controlled by the project owner and the DNS configuration supplied by Clerk.

## Browser end-to-end testing

The Playwright browser suite covers Clerk sign-in/sign-up rendering, session restoration, profile persistence, logout, Clerk-managed account recovery, direct/group chat, realtime read receipts, planner CRUD, mock social-account connection, analytics refresh, cross-user authorization, responsive layout, keyboard behavior and axe accessibility scans. Authenticated browser journeys require Clerk test-instance keys and pre-created test identities. Set `CLERK_E2E_EMAIL` for the primary identity and `CLERK_E2E_SECONDARY_EMAIL` for the second identity used by chat and cross-user authorization. Both accounts must have verified email addresses in the Clerk test instance. The `@clerk/testing` Playwright setup creates short-lived test sign-in tokens through the Clerk Backend API, so E2E passwords are not required. Provide `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY` and `VITE_CLERK_PUBLISHABLE_KEY` to the test process; do not commit these values. Tests that require missing configuration are skipped rather than falling back to the removed local registration API.

`corepack pnpm test:phase12` runs a separate isolated API/database load smoke: 400 liveness/readiness requests at concurrency 10 with a 1,000 ms p95 threshold per endpoint. It is a local regression baseline, not a production capacity benchmark.

On this Linux development machine, run the suite with the installed Brave browser as Chromium:

PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/brave.com/brave/brave corepack pnpm test:phase12:e2e

The Phase 12 runner archives its output to `docs/evidence/phase-12-e2e-results.log`. Successful Chromium desktop and 390x844 mobile screenshots are stored in `docs/evidence/screenshots/`; responsive assertions cover five widths across five authenticated routes. Axe scans cover eight routes with no serious/critical violations in Chromium and Firefox. Socket.IO integration coverage includes 30 reconnect cycles and a 30-second authenticated soak. Gitleaks scans the working tree and available Git history; `.github/workflows/secret-scan.yml` repeats the scan on push and pull requests. Install managed browser builds on another machine with Playwright's browser installer; CI should provision Chromium and Firefox before running the suite.

## Project documentation

See [docs/README.md](docs/README.md) for the documentation index, [the documentation closeout](docs/documentation-closeout-2026-12-21.md) for the final v1.0.0 documentation status, and [docs/plan.md](docs/plan.md) for the phase-by-phase execution roadmap. Requirements, architecture, technical decisions, development history, test results, report preparation notes, and evidence are maintained under `docs/`.

## Scope decisions

- PostgreSQL is the single application database.
- No dedicated media/object-storage service is part of the architecture.
- Social integration for this release is mock-only: mock accounts, metrics and publishing remain; live provider APIs, OAuth and live publishing are deferred until a platform and authorized access are selected.
- Hono handles HTTP routes. Socket.IO is attached to the Node HTTP server separately for realtime events and revalidates the same Clerk session token for protected events.
- Registration creates only normal user accounts; admin management is not exposed publicly.
- Sign-in, sign-up, email verification, recovery and session lifecycle are delegated to Clerk. Nexus maps verified Clerk identities to its own stable UUID user records. Local Clerk testing is separate from Production verification. Production Clerk session restoration is currently blocked by the unavailable custom-domain/DNS configuration; see the Phase 13 status report.
- Chat message/typing rate limits are in-memory and single-process; production multi-replica deployment requires a shared limiter.

## License

No license file is currently published in this repository. Reuse and redistribution permissions have not been declared.

### Content and image links

Nexus posts and messages are persisted in its own PostgreSQL database. Text is primary; an optional external HTTP(S) image URL can be attached to a post or message. Nexus stores the URL only—it does not upload, proxy, transform, or host image files.
