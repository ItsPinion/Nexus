# Nexus

A unified workspace for social media analytics, content scheduling, and real-time team messaging.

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

5. Run the development seed strategy:

   ```bash
   corepack pnpm db:seed
   ```

   This command intentionally inserts no demo users or default credentials. Create accounts through the registration flow; the database remains empty after migrations until a user registers.

6. Start the web app and API:

   ```bash
   corepack pnpm dev
   ```

   Web: http://localhost:5173

   API liveness: http://localhost:3000/health

   API readiness (includes a PostgreSQL connection check): http://localhost:3000/health/ready

## Environment configuration

The API validates `DATABASE_URL`, `API_PORT`, and `WEB_ORIGIN` with Zod before serving requests. The DB package validates the PostgreSQL URL before creating its connection pool. Password reset email delivery uses Resend: set `RESEND_API_KEY` and a verified-sender `MAIL_FROM` value in the API environment before enabling password recovery in production. In local development without these values, the API logs the reset URL to its terminal. Never commit API keys or reset links. Production email delivery requires sender configuration and is a deployment prerequisite; it has not been verified against a production Resend account.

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

The Phase 1 validator checks document coverage and consistency. It does not test runtime application behavior. Phase 3 implements Argon2id password hashing, opaque short-lived access tokens, rotating HttpOnly refresh cookies, self-profile authorization, exact-Origin checks, single-process IP rate limits, and Socket.IO access-token authentication. See [the Phase 3 design](docs/phase-3/authentication-design.md) for API routes, lifetimes, limits, and deferred account workflows.

## Browser end-to-end testing

The Playwright browser suite covers registration, login, session restoration, profile persistence, logout, password recovery, direct/group chat, realtime read receipts, planner CRUD, mock social-account connection, analytics refresh, cross-user authorization, responsive layout, keyboard behavior and axe accessibility scans. `corepack pnpm test:phase12:e2e` runs nine tests in Chromium and nine in Firefox against a fresh isolated PostgreSQL database. The runner restarts only its isolated API between spec files and browser projects so the real in-memory registration rate limit remains enabled without unrelated specs exhausting its allowance. Only the runner's own database resources are removed.

`corepack pnpm test:phase12` runs a separate isolated API/database load smoke: 400 liveness/readiness requests at concurrency 10 with a 1,000 ms p95 threshold per endpoint. It is a local regression baseline, not a production capacity benchmark.

On this Linux development machine, run the suite with the installed Brave browser as Chromium:

PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/brave.com/brave/brave corepack pnpm test:phase12:e2e

The Phase 12 runner archives its output to `docs/evidence/phase-12-e2e-results.log`. Successful Chromium desktop and 390x844 mobile screenshots are stored in `docs/evidence/screenshots/`; responsive assertions cover five widths across five authenticated routes. Axe scans cover eight routes with no serious/critical violations in Chromium and Firefox. Socket.IO integration coverage includes 30 reconnect cycles and a 30-second authenticated soak. Gitleaks scans the working tree and available Git history; `.github/workflows/secret-scan.yml` repeats the scan on push and pull requests. Install managed browser builds on another machine with Playwright's browser installer; CI should provision Chromium and Firefox before running the suite.

## Project documentation

See [docs/README.md](docs/README.md) for the documentation index and [docs/plan.md](docs/plan.md) for the phase-by-phase execution roadmap. Requirements, architecture, technical decisions, development history, test results, report preparation notes, and evidence are maintained under `docs/`.

## Scope decisions

- PostgreSQL is the single application database.
- No dedicated media/object-storage service is part of the architecture.
- Social integration for this release is mock-only: mock accounts, metrics and publishing remain; live provider APIs, OAuth and live publishing are deferred until a platform and authorized access are selected.
- Hono handles HTTP routes. Socket.IO is attached to the Node HTTP server separately for realtime events and uses the same access-token identity verifier.
- Registration creates only normal user accounts; admin management is not exposed publicly.
- Password reset is implemented with expiring single-use tokens, generic account-enumeration-safe responses, and session revocation. Production email delivery requires Resend configuration. Email verification, email changes, account deletion and distributed rate limiting remain deferred.
- The authentication rate limiter is in-memory and single-process; production multi-replica deployment requires a shared limiter.

## License

TBD.

### Content and image links

Nexus posts and messages are persisted in its own PostgreSQL database. Text is primary; an optional external HTTP(S) image URL can be attached to a post or message. Nexus stores the URL only—it does not upload, proxy, transform, or host image files.
