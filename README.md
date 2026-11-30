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

5. Run the Phase 2 seed strategy:

   ```bash
   corepack pnpm db:seed
   ```

   This command intentionally inserts no demo users. User fixtures are deferred until Phase 3 defines password hashing and account lifecycle; the Phase 2 database remains empty after migrations.

6. Start the web app and API:

   ```bash
   corepack pnpm dev
   ```

   Web: http://localhost:5173

   API liveness: http://localhost:3000/health

   API readiness (includes a PostgreSQL connection check): http://localhost:3000/health/ready

## Environment configuration

The API validates `DATABASE_URL`, `API_PORT`, and `WEB_ORIGIN` with Zod before serving requests. The DB package validates the PostgreSQL URL before creating its connection pool. Missing or invalid configuration produces a field-specific startup error without printing credentials.

Keep the API and DB `DATABASE_URL` values aligned. The DB package's `.env` is also the Compose environment source; Compose interpolates `POSTGRES_HOST_PORT` from it when using the documented `--env-file` command.

Actual local environment files are ignored by Git and should have mode `600`. The tracked `.env.example` files contain development-only values and are templates, not production secrets.

## Database reset safety

A normal `docker compose down` stops the local database but preserves its volume. Resetting the DB removes local PostgreSQL data and is destructive. The guarded command refuses to run without an exact confirmation token and refuses production markers:

```bash
NEXUS_DB_RESET_CONFIRM=DELETE_LOCAL_NEXUS_DATA corepack pnpm db:reset
```

Run this only when you intentionally want to delete the local Nexus Compose database. The reset script targets the explicitly named `nexus` Compose project; it is not part of setup or automated test cleanup.

## Useful commands

| Command                     | Purpose                                                           |
| --------------------------- | ----------------------------------------------------------------- |
| `corepack pnpm dev`         | Start web and API in development mode                             |
| `corepack pnpm typecheck`   | Type-check workspace packages                                     |
| `corepack pnpm build`       | Build workspace packages                                          |
| `corepack pnpm db:generate` | Generate Drizzle migrations from schema changes                   |
| `corepack pnpm db:migrate`  | Apply committed/pending database migrations                       |
| `corepack pnpm db:seed`     | Run the intentionally empty Phase 2 seed strategy                 |
| `corepack pnpm db:reset`    | Guarded destructive reset of the local database volume            |
| `corepack pnpm db:studio`   | Open Drizzle Studio                                               |
| `corepack pnpm test:phase0` | Run Phase 0 clean-checkout verification                           |
| `corepack pnpm test:phase1` | Validate Phase 1 requirements/design artifacts                    |
| `corepack pnpm test:phase2` | Run Phase 2 env, Compose, migration, DB, API, and lifecycle tests |

The Phase 2 test runner creates a uniquely named temporary Compose project, a temporary database volume and network, and a temporary API process. It does not stop, reset, or reuse the normal `nexus` development database. Test output is temporary by default. To archive it in `docs/evidence/phase-2-test-results.log`, run:

```bash
ARCHIVE_PHASE2_RESULTS=1 corepack pnpm test:phase2
```

Phase 0 and Phase 1 evidence archive options:

```bash
ARCHIVE_PHASE0_RESULTS=1 corepack pnpm test:phase0
ARCHIVE_PHASE1_RESULTS=1 corepack pnpm test:phase1
```

The Phase 1 validator checks document coverage and consistency. It does not test runtime application behavior.

## Project documentation

See [docs/README.md](docs/README.md) for the documentation index and [docs/plan.md](docs/plan.md) for the phase-by-phase execution roadmap. Requirements, architecture, technical decisions, development history, test results, report preparation notes, and evidence are maintained under `docs/`.

## Scope decisions

- PostgreSQL is the single application database.
- No dedicated media/object-storage service is part of the architecture.
- Social provider integration starts with mock data; real provider access depends on platform API permissions.
- Hono handles HTTP routes. Socket.IO is attached to the Node HTTP server separately for realtime events.
- The current repository is a foundation scaffold; planned product features are not represented as completed.

## License

TBD.
