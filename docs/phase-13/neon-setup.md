# Neon setup for Nexus

This repository already uses Drizzle ORM and PostgreSQL. These steps connect the existing schema to Neon without changing the application data model.

## 1. Create the Neon project

1. Sign in at https://console.neon.tech/.
2. Create a project named nexus.
3. Choose a PostgreSQL version supported by the deployment target. PostgreSQL 17 matches the local integration-test database used for current verification.
4. Choose a region close to the eventual API runtime.
5. Use the default primary branch for the first environment. Preview/test branches can be added later.

## 2. Copy two connection strings

In the Neon Console, open the project's Connect dialog and copy both forms:

- **Pooled connection:** the hostname contains -pooler. This is the application runtime connection.
- **Direct connection:** the hostname does not contain -pooler. Use the restricted nexus_app role on this endpoint for Socket.IO LISTEN/NOTIFY; use the separate nexus_owner role for Drizzle Kit migrations.

Do not paste either connection string into chat, source code, screenshots, issue trackers or documentation.

## 3. Configure local environment files

The environment files are ignored by Git. Keep the local Docker Compose setup unchanged unless intentionally switching local development to Neon.

For local API integration against Neon, set the pooled string in apps/api/.env:

    DATABASE_URL=postgresql://...-pooler.../neondb?sslmode=require

For Drizzle Kit, set both values in packages/db/.env:

    DATABASE_URL=postgresql://...-pooler.../neondb?sslmode=require
    MIGRATION_DATABASE_URL=postgresql://.../neondb?sslmode=require

Keep the existing POSTGRES_* settings in packages/db/.env if you still use local Docker Compose. Never commit either .env file.

For production, put DATABASE_URL (pooled nexus_app) and DATABASE_URL_DIRECT (direct nexus_app, for Socket.IO) in the API environment. Supply MIGRATION_DATABASE_URL (direct nexus_owner) only to the trusted release/migration environment. None of these URLs belongs in Vercel's static frontend environment.

## 4. Apply the existing Drizzle migrations

Review the migration files first. Then run:

    corepack pnpm db:migrate

The Drizzle config uses MIGRATION_DATABASE_URL when present. Do not run db:reset or destructive seed scripts against the Neon production database.

After migration, verify the API's /health/ready endpoint against Neon and run database-backed integration checks against a separate test branch/database rather than production data.

## 5. Production release checks

Before enabling real users:

- Confirm the API and worker use the pooled runtime URL.
- Confirm the migration pipeline uses the direct URL.
- Keep connection pool sizes conservative and monitor Neon compute/connection usage.
- Enable an appropriate backup/restore plan and test restoration into a separate Neon database/branch.
- Confirm production secrets are not exposed in frontend bundles, build logs or Git history.

## Provisioned state — 10 December 2026

- Neon project nexus, ID patient-grass-21857425, region aws-ap-southeast-1 (Singapore), PostgreSQL 17.
- Default branch main, ID br-bold-frog-biyuuy6h.
- Database nexus.
- Runtime database role nexus_app, scoped to read/write access on the public schema.
- Migration/owner role nexus_owner.
- All 11 committed Drizzle migrations applied successfully, including 0010_socket_io_attachments.
- Neon reports 12 application tables and the Drizzle migration journal.
- Live Nexus API test with apps/api/.env.neon: /health returned HTTP 200; /health/ready returned HTTP 200 with database status ok.
- The runtime and direct connection strings are stored only in apps/api/.env.neon and packages/db/.env.neon, ignored by Git and chmod 600. They are not embedded in this guide.

The hosted database is connected and ready for the deployed Hono API and Socket.IO Postgres adapter. Both Vercel projects are deployed. Current release state, including the Clerk Production domain blocker and accepted backup risk, is recorded in [current Production status](current-production-status-2026-12-19.md).

## Production Clerk schema update — 19 December 2026

Drizzle migration 0011 is now applied on Neon Production and recorded in the migration journal. The migration adds a nullable unique `users.clerk_user_id` column and makes `users.password_hash` nullable so Clerk-provisioned users can be created without a Nexus-owned password. It does not delete or overwrite existing password hashes, user records, sessions or reset-token tables.

Post-migration read-only verification returned: six users, six users with no Clerk identity linked yet, zero users with a null legacy password hash, twelve legacy session rows, zero password-reset-token rows, and twelve migration-journal entries.

The project owner waived a separately managed backup/restore workflow (accepted operational risk). Clerk manages authentication-related email delivery, so no Nexus Resend sender is required for sign-up verification or password reset. A real Production Clerk sign-in and verified-email link check remains outstanding and requires a project-controlled mailbox.

## Current Production state — 19 December 2026

The hosted database is connected and ready for the deployed Hono API. All 11 committed Drizzle migrations are applied. Migration 0011 adds nullable unique `users.clerk_user_id` and makes `users.password_hash` nullable for new Clerk-provisioned users while preserving existing hashes, user rows, legacy sessions and the password-reset-token table.

The last read-only Production counts were six users, zero Clerk-linked users, six awaiting Clerk linking, six preserved password hashes, twelve legacy session rows and zero reset-token rows. The owner waived a separately managed backup/restore workflow; this is an accepted operational risk.

Clerk manages authentication-related verification and recovery email. A Nexus Resend sender is not required for Clerk sign-up or recovery flows.

Production Clerk session restoration is currently blocked. The deployed live publishable key embeds `clerk.nexus-web-green.vercel.app`, and the project owner has no custom domain or DNS control. Clerk's Production deployment requires a domain the owner controls and DNS records. Do not treat the current Production browser as authenticated or switch Development credentials into the Production environment as a workaround. See [current Production status](current-production-status-2026-12-19.md).

The worker endpoint secret is synchronized. Manual run #23 returned authenticated HTTP 200 with `processed: 0`; a separate controlled mock due-job run persisted one successful attempt.

## Provisioned Neon implementation details — 19 December 2026

The existing hosted project is:

| Property | Provisioned state |
| --- | --- |
| Project | `nexus` |
| Region | AWS Asia Pacific (Singapore), `aws-ap-southeast-1` |
| PostgreSQL | 17 |
| Primary branch | `main` |
| Database | `nexus` |
| Runtime role | `nexus_app`, restricted application read/write |
| Migration role | `nexus_owner`, used only by the trusted Drizzle migration step |
| Migration history | 11 committed migrations applied, including `0011_clerk_auth` |

The DB package uses Postgres.js with `prepare: false` for transaction-pool compatibility and a maximum of five connections per normal API/worker process. `DATABASE_URL_DIRECT` is kept separate for Socket.IO PostgreSQL LISTEN/NOTIFY and uses the restricted runtime role. `MIGRATION_DATABASE_URL` is a direct connection using the owner role and must not be placed in the web app or ordinary API runtime. Real connection strings are intentionally not recorded here.

## Historical isolated restore test — 11 December 2026

A manual snapshot of Neon Production `main` was restored into a temporary isolated branch. The restored branch reached `ready` with `restore_status: restored`; twelve application tables and the Drizzle migration journal matched the source inventory. The temporary snapshot and restore branch expired on 12 December 2026. Production `main` was not replaced or modified.

This test proves that a one-time isolated restore path worked at that date. It is not a current retained snapshot or a durable backup policy. The project owner later waived separately managed backup/restore as an accepted risk. Do not claim independent retained backup or complete disaster recovery.
