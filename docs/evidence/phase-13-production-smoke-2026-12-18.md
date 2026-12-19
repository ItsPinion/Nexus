[Reading 66 lines from start (total: 66 lines, 0 remaining)]

# Phase 13 — Production smoke and operational audit

**Date:** 18 December 2026  
**Source commit:** 5394fdab34755ea358eeda00c47ddff363489606 on main  
**Scope:** Initial read-only production checks and configuration inventory, followed by controlled authenticated E2E verification. Three synthetic test identities, one direct conversation, one mock social account, one synthetic post and one publishing job were created in Production; those test fixtures remain pending explicit cleanup authorisation. No schema migration or live social-provider call was performed.

## Production deployment and HTTP checks

| Check                                        | Result                | Interpretation                                                                             |
| -------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------ |
| Web /                                        | HTTP 200              | SPA is reachable                                                                           |
| Web /login                                   | HTTP 200              | Login route is served                                                                      |
| API /health                                  | HTTP 200              | API liveness is healthy                                                                    |
| API /health/ready                            | HTTP 200, database ok | API can reach Neon                                                                         |
| API /api/v1/users/me without a session       | HTTP 401              | Expected authentication rejection                                                          |
| Web proxy /api/v1/users/me without a session | HTTP 401              | Same-origin proxy reaches Hono; 401 is expected                                            |
| CORS preflight to API from the web origin    | HTTP 204              | Exact origin and credential headers accepted; this alone does not validate cookie delivery |

The Vercel API Production deployment is READY from main commit 5394fda (dpl_66CsXt6sn86CAT2EzNysWcH8J52h). After correcting the frontend environment, the web project was redeployed from the same commit and reached READY as dpl_6pEE4V4FsErUHqqtiqzUPHGLEBkg, with the canonical nexus-web-green.vercel.app alias.

## Authentication routing correction

The Public Suffix List version dated 17 December 2026 contains vercel.app in its PRIVATE section. Therefore nexus-web-green.vercel.app and nexus-api-vert.vercel.app are separate sites, not same-site subdomains. The production frontend environment had VITE_API_URL=https://nexus-api-vert.vercel.app, while the existing refresh cookie is SameSite=Lax. MDN documents that Lax cookies are excluded from cross-site fetch requests even when credentials are included.

The Production environment variable VITE_API_URL was changed to an empty value on 18 December 2026. The existing Vercel web rewrite under apps/web/vercel.json sends /api/* to the API project. VITE_SOCKET_URL remains set to the API domain for Socket.IO. The web project was redeployed from the same main commit. Deployment dpl_6pEE4V4FsErUHqqtiqzUPHGLEBkg reached READY and Vercel assigned the production alias nexus-web-green.vercel.app. Post-redeploy HTTP checks returned 200 for web / and /login, and 200 for API /health and /health/ready (database ok).

A Chromium browser check first confirmed same-origin proxy routing. A follow-up authenticated Production E2E completed on 18 December 2026: **34/34 checks passed** across two isolated accounts. Both registered and logged in through the UI; the refresh cookie was HttpOnly, scoped to /api/v1/auth and SameSite=Lax; refresh rotation issued a new cookie; authenticated profiles returned HTTP 200; direct chat and Socket.IO joins succeeded; a message was persisted and delivered to the second account; the member socket disconnected, reconnected and rejoined; a post-reconnect message was delivered; history contained both messages; logout revoked both sessions; refresh after logout returned HTTP 401; the protected route redirected to /login; and there were zero browser JavaScript errors.

## Neon database state

The live Neon project query returned:

- Project nexus, PostgreSQL 17, aws-ap-southeast-1, Free plan.
- Default branch main, state ready, current branch protection false.
- Point-in-time history retention 21600 seconds.
- Zero currently retained manual snapshots.
- Empty scheduled snapshot schedule.
- Eleven migration journal records.
- Twelve application tables in public: conversation_members, conversations, message_receipts, messages, password_reset_tokens, posts, publishing_attempts, publishing_jobs, sessions, social_accounts, socket_io_attachments, and users.
- The separate drizzle.__drizzle_migrations table is present.

An attempt to enable branch protection returned HTTP 422 because the current Neon plan does not support protected branches. The earlier 11 December snapshot/restore exercise used a temporary snapshot and branch that expired the following day; it is not a current backup. A durable backup policy and current restore rehearsal remain release blockers. Manual snapshot storage is billed separately, so no new paid snapshot was created during this audit.

## Resend and publishing worker

- Vercel API Production environment inventory does not contain RESEND_API_KEY or MAIL_FROM.
- Resend domain inventory returned one failed domain associated with a different project. There is no verified Nexus sender domain available; it was not reused.
- GitHub Actions scheduled workflow run #18 (18 December 2026, 15:22:43 UTC) failed: the publishing endpoint returned HTTP 401 on all three curl retries. A controlled request using the current Vercel Production WORKER_SECRET returned HTTP 200 with processed: 1 at 15:55:02 UTC. Neon then showed the synthetic job as succeeded with attempts=1 and one publishing_attempts row whose result was succeeded. This proves the worker handler, mock job processing and attempt persistence. It also shows GitHub Actions NEXUS_WORKER_SECRET does not match the deployed API secret; scheduled automation remains blocked until the two values are synchronised. The E2E provider capability response reported liveApi=false and publishing=false; no live provider was contacted.

## Clerk migration boundary

The current Production deployment is still based on main and uses the existing Nexus auth implementation. The Clerk auth migration remains an open draft PR (#1); its migration removes the legacy password/session/reset-token data model. Do not merge or deploy that destructive migration before a retained production backup and tested rollback/cutover plan exist.

A separate local browser check on the developer's uncommitted worktree reported window.Clerk.version = 6.50.1, Clerk loaded, and zero browser page errors. This local result does not establish the runtime version on the protected Vercel Preview deployment or the Production Clerk instance. Validate the actual browser's window.Clerk?.version and the instance's configured minimum if the outdated-runtime warning reappears.

## Monitoring note

The API runtime-error summary included four 300-second /api/socket-io timeout entries associated with a Preview deployment on feat/clerk-auth-migration, SHA 273a932, not the current Production deployment. No web runtime error group was returned for the last 24-hour query. The 30-minute web/API warning query returned no entries. Hobby log-retention limits prevent treating these queries as comprehensive historical monitoring.

## Release gates left open

1. Select and approve a durable backup approach, then test restore and Vercel rollback separately.
2. Synchronise GitHub Actions NEXUS_WORKER_SECRET with Vercel API Production WORKER_SECRET and verify a scheduled/manual workflow run succeeds.
3. Configure and test a verified Nexus Resend sender.
4. Capture final demo evidence and complete the official internship report.
5. Approve cleanup of the three synthetic E2E test identities and their related test-only records still present in Production.

[executed on device: prottoy-pc (e2d79a0a-6a9d-46e8-bde9-bb02e51fa3f3)]

## Addendum — 19 December 2026

This addendum records follow-up actions after the 18 December Production smoke audit. Earlier sections remain a historical snapshot of what was observed on 18 December.

### Publishing worker

- The GitHub Actions repository secret was synchronized with the Vercel API Production worker secret by the project owner.
- Manual workflow run #23 completed successfully on 19 December. The authenticated request returned HTTP 200 with `processed: 0`; no jobs were due at the time of that invocation.
- A controlled mock publishing job had already been processed successfully through the authenticated endpoint, with one succeeded publishing attempt persisted in Neon. The mock provider reported `liveApi=false` and `publishing=false`; no real social provider was contacted.

### Clerk migration and Production data boundary

- PR #1 (`feat/clerk-auth-migration`) was synchronized with current `main`. The preceding synchronized commit passed GitHub CI, Secret Scan, 153/153 Phase 1 design checks, workspace type-check/build, 43/43 API/database tests on a disposable PostgreSQL 17 database, and web/API Preview deployment checks.
- A read-only Production schema/data check confirmed that the Clerk identity column had not yet been applied. Aggregate counts were six user rows, twelve legacy session rows and zero password-reset-token rows. No Production user rows or auth records were modified by this inspection.
- Migration 0011 was revised to be additive-only: it adds a nullable `users.clerk_user_id` column and a unique constraint. It does not drop the existing password hash column, legacy sessions table or password-reset-token table.
- The first Clerk sign-in links an existing Nexus account only via a verified Clerk primary email, preserving the Nexus UUID and role. New verified Clerk identities can be provisioned as new Nexus users; duplicate identity claims are rejected.
- The latest additive-only migration commit is `c88bc517f643f5e438d7c14443d0adb38a69304f`. Its own CI/Secret Scan and refreshed Preview checks are pending at the time of this addendum. Production still runs the legacy auth implementation; no Clerk Production migration or deployment has occurred.

### Owner decisions

- On 19 December, the project owner explicitly waived a separately managed backup/restore workflow. This is an accepted operational risk, not a claim that a backup or restore copy exists. The initial Clerk migration is kept additive-only to avoid destructive database changes.
- Clerk is the selected authentication provider and will manage sign-up verification and password-reset email delivery. No Nexus Resend sender, `RESEND_API_KEY` or `MAIL_FROM` is required for those authentication flows.
- The three synthetic Production E2E test identities and associated test-only records remain pending cleanup approval; no cleanup was performed.

### Remaining handover gates

- Complete fresh CI, Secret Scan and Vercel Preview checks for the latest additive-only migration commit.
- Complete the coordinated Clerk Production cutover and verify existing-user linking, sign-in, logout/session restoration, API authorization and Socket.IO.
- Capture final demo evidence and complete the official internship report.
- Obtain explicit approval before deleting the three synthetic Production E2E identities and associated records.

## Addendum — Clerk Production cutover (19 December 2026)

### Merge, schema and deployments

- Clerk authentication PR #1 was merged into `main` as commit `b445becad81ebd44146e1526ebc773cafdc725e7`.
- Production migration 0011 was applied to Neon main and recorded in `drizzle.__drizzle_migrations` with its migration-file SHA-256. It adds nullable unique `users.clerk_user_id`, relaxes the legacy `password_hash` NOT NULL constraint, and does not drop or clear any existing password hashes, users, sessions or reset-token tables.
- Post-migration aggregate verification: 6 users, 6 awaiting Clerk linking, 0 null password hashes, 12 legacy session rows, 0 password-reset-token rows, and 12 Drizzle migration-journal records. No Production user rows were modified by the migration.
- Production API deployment `dpl_EbTFgkYU1vFbT2VdoeGmNDjLYoZD` and web deployment `dpl_E7ywMcxsuy8vtXxr79LsfH8hGWZL` both reached `READY` on the merged commit. Production aliases are `nexus-api-vert.vercel.app` and `nexus-web-green.vercel.app`.
- Live smoke checks from the connected development machine returned HTTP 200 for API `/health`, API `/health/ready` (database `ok`), web `/` and web `/login`.
- GitHub post-merge CI run #46 and Secret Scan #107 passed.
- The Production web publishable key matches the API publishable key, and the API has a live Clerk secret key configured. No key values are included in this evidence.

### Verification boundary

- Existing Production browser E2E **34/34** was run before the Clerk cutover against the legacy-auth application. It must not be represented as Clerk Production E2E.
- Clerk Preview/browser coverage and the 43/43 API/database suite passed during migration validation. Post-merge CI also passed migration, type-check, build, API/database tests and formatting.
- A real Production Clerk sign-in, verified-email linking of an existing account, session restoration/logout and authenticated Socket.IO check still requires a project-controlled mailbox/account. No real user sign-in was simulated and no test user was created for this post-cutover smoke.

### Decisions and remaining items

- The project owner explicitly waived a separately managed backup/restore workflow. This is an accepted operational risk; no independent retained backup is claimed. Migration 0011 was deliberately kept non-destructive and preserves legacy auth data.
- Clerk manages authentication-related verification and password-reset email delivery. No Nexus Resend sender or `RESEND_API_KEY`/`MAIL_FROM` is required for these auth flows.
- The three synthetic Production E2E identities and related test-only records remain pending explicit cleanup approval; no cleanup was performed.
- Remaining Phase 13 work: complete the real account sign-in/linking check, capture final demo evidence, and complete the official internship report and handover.

## Addendum — owner-reported Clerk login test (19 December 2026)

- The project owner confirmed that the Production Clerk login test completed successfully and sign-in worked as expected.
- Evidence classification: owner-reported smoke result. No screenshot, browser trace, response transcript or automated Production Clerk E2E artifact was supplied with the confirmation.
- This closes the initial Production login smoke check. It does not by itself establish verified-primary-email linking of an existing Nexus user, profile persistence, logout/session restoration or authenticated Socket.IO; those remain separately tracked unless they were covered by the owner-run test.
- The 34/34 Production browser E2E result predates the Clerk cutover and remains evidence for the old legacy-auth application only.
