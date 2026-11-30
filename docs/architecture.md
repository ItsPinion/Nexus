# System Architecture — Nexus

**Architecture style:** Modular monolith in a pnpm workspace monorepo.  
**Runtime:** Node.js (minimum version declared by the root package: 22).  
**Current implementation status:** Initial scaffold only.

## 1. High-level components

- **Web client (apps/web):** React + TypeScript + Vite. Tailwind CSS is integrated through the Vite plugin. Recharts and Socket.IO client dependencies are present.
- **HTTP API (apps/api):** Hono application running through @hono/node-server on Node.js.
- **Realtime server:** Socket.IO is attached to the Node HTTP server created by the Hono Node adapter. REST and Socket.IO share the configured port.
- **Database package (packages/db):** Drizzle ORM with the PostgreSQL driver and schema definitions.
- **Shared package (packages/shared):** reusable Zod schemas and shared TypeScript contracts.
- **Database service:** PostgreSQL 17 Alpine is defined in Docker Compose for local development.

## 2. Logical request flow

React web client communicates with Hono through REST and with Socket.IO through realtime events. Hono and Socket.IO access PostgreSQL through the database package. Planned scheduled jobs and provider adapters will access external social platform APIs.

The scheduled worker and external provider integration are not yet implemented.

## 3. Repository boundaries

| Path            | Responsibility                                        |
| --------------- | ----------------------------------------------------- |
| apps/web        | Pages, feature UI, client API calls, Socket.IO client |
| apps/api        | HTTP routes, middleware, services, Socket.IO events   |
| packages/db     | PostgreSQL connection, Drizzle schema, migrations     |
| packages/shared | Shared types and validation schemas                   |
| docs            | Engineering record and report source material         |

## 4. Planned backend modules

Authentication, users/profiles, social accounts, analytics, posts, scheduling, chat/conversations, messages, and notifications. Module boundaries are planned; corresponding feature endpoints and services are not yet implemented.

## 5. Data model direction

The current Drizzle schema contains a users table with UUID identifier, email, password hash, display name, role, and timestamps. This is the only application entity currently represented in the inspected schema.

A proposed conceptual model for planned entities is documented in [Phase 1 data model and ER diagram](phase-1/data-model.md). It is a design artifact, not an implemented schema or migration.

Planned entities include social accounts, metric snapshots, posts, platform-specific post records, scheduled publishing jobs, conversations, conversation members, messages, message receipts, and notifications. Their final columns, keys, retention rules, and indexes must be designed before implementation.

## 6. Persistence and media policy

PostgreSQL is the single application database. No MongoDB instance or dedicated media/object-storage service is planned. Do not store secrets in source control. The local Docker Compose file defines a development database and a named volume; its sample password is for local development only and must not be reused in production.

## 7. Security boundaries

Authentication, route-level authorization, Socket.IO handshake authentication, conversation membership checks, provider-token handling, and encryption policy remain implementation work. Every socket event must be authorized server-side; hiding a UI control is not authorization.

## 8. Social API boundary

Provider adapters should isolate platform-specific OAuth, metrics, rate limits, and publishing behavior from the core application. Mock providers are the initial development target. Live integration remains subject to platform access and technical feasibility.
