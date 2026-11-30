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
scripts/     Repeatable project verification scripts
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

2. Create app-specific local environment files:

   ```bash
   cp apps/api/.env.example apps/api/.env
   cp packages/db/.env.example packages/db/.env
   ```

   These examples use local development credentials only. Do not reuse them in production or commit real `.env` files.

3. Start PostgreSQL:

   ```bash
   docker compose up -d --wait db
   ```

4. Apply the committed database migrations:

   ```bash
   corepack pnpm db:migrate
   ```

   When you intentionally change a Drizzle schema, generate a new migration and commit the generated SQL and metadata:

   ```bash
   corepack pnpm db:generate
   corepack pnpm db:migrate
   ```

   Do not regenerate migrations just to start an existing checkout.

5. Start the web app and API:

   ```bash
   corepack pnpm dev
   ```

   Web: http://localhost:5173

   API health: http://localhost:3000/health

## Useful commands

| Command                     | Purpose                                           |
| --------------------------- | ------------------------------------------------- |
| `corepack pnpm dev`         | Start web and API in development mode             |
| `corepack pnpm typecheck`   | Type-check workspace packages                     |
| `corepack pnpm build`       | Build workspace packages                          |
| `corepack pnpm db:generate` | Generate Drizzle migrations from schema changes   |
| `corepack pnpm db:migrate`  | Apply committed/pending database migrations       |
| `corepack pnpm db:studio`   | Open Drizzle Studio                               |
| `corepack pnpm test:phase0` | Run the Phase 0 clean-checkout verification suite |
| `corepack pnpm test:phase1` | Validate Phase 1 requirements/design artifacts    |

By default, the test runner keeps its output in a temporary file so the source checkout remains clean during verification. To archive the run output in `docs/evidence/phase-0-test-results.log`, run:

```bash
ARCHIVE_PHASE0_RESULTS=1 corepack pnpm test:phase0
```

Archiving updates the evidence file; commit that evidence before the next clean-checkout run.

To validate Phase 1 design documents and archive its results:

```bash
ARCHIVE_PHASE1_RESULTS=1 corepack pnpm test:phase1
```

This validator checks document coverage and consistency. It does not test the runtime behavior of planned application features.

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
