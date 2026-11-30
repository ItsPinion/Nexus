# Nexus

A unified workspace for social media analytics, content scheduling, and real-time team messaging.

## Stack

- **Web:** React, TypeScript, Vite, Tailwind CSS
- **API:** Hono on Node.js
- **Database:** PostgreSQL + Drizzle ORM
- **Realtime:** Socket.IO
- **Validation:** Zod
- **Charts:** Recharts
- **Tooling:** pnpm workspaces, Docker Compose

## Repository layout

```
apps/
  web/       React application
  api/       Hono HTTP API and Socket.IO server
packages/
  db/        Drizzle schema and database client
  shared/    Shared validation schemas and types
```

## Project status

Initial scaffold. Feature implementation will be developed incrementally.

## Scope decisions

- PostgreSQL is the single application database.
- No media/object storage service is part of the architecture.
- Social provider integration starts with mock data; real provider access depends on platform API permissions.
- Hono handles HTTP routes. Socket.IO is attached to the Node HTTP server separately for realtime events.

## Getting started

Prerequisites: Node.js 22+, pnpm, and Docker.

```bash
pnpm install
docker compose up -d db
pnpm dev
```

Environment variables are documented in each app's `.env.example`.

## License

TBD.
