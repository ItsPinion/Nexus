# Phase 13 — Production smoke and operational audit

**Date:** 18 December 2026  
**Source commit:** 5394fdab34755ea358eeda00c47ddff363489606 on main  
**Scope:** Read-only production checks, configuration inventory, Neon recovery posture and the controlled web HTTP-base correction. No production database data was changed.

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

A Chromium browser check then fetched /api/v1/users/me with credentials included from the live login page. The request URL remained https://nexus-web-green.vercel.app/api/v1/users/me, returned the expected unauthenticated HTTP 401 JSON, and produced zero page errors. This confirms same-origin proxy routing after the redeployment. It does not prove a logged-in cookie lifecycle: dedicated registration/login/refresh/logout and chat E2E remain open.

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
- The scheduled worker's latest recorded successful endpoint invocation on 17 December returned processed: 0. Endpoint authentication/endpoint wiring is demonstrated; due-job processing and the persisted attempt record are not yet demonstrated.

## Clerk migration boundary

The current Production deployment is still based on main and uses the existing Nexus auth implementation. The Clerk auth migration remains an open draft PR (#1); its migration removes the legacy password/session/reset-token data model. Do not merge or deploy that destructive migration before a retained production backup and tested rollback/cutover plan exist.

A separate local browser check on the developer's uncommitted worktree reported window.Clerk.version = 6.50.1, Clerk loaded, and zero browser page errors. This local result does not establish the runtime version on the protected Vercel Preview deployment or the Production Clerk instance. Validate the actual browser's window.Clerk?.version and the instance's configured minimum if the outdated-runtime warning reappears.

## Monitoring note

The API runtime-error summary included four 300-second /api/socket-io timeout entries associated with a Preview deployment on feat/clerk-auth-migration, SHA 273a932, not the current Production deployment. No web runtime error group was returned for the last 24-hour query. The 30-minute web/API warning query returned no entries. Hobby log-retention limits prevent treating these queries as comprehensive historical monitoring.

## Release gates left open

1. Confirm the fresh web Production deployment is READY and the production alias resolves to it.
2. Re-run live HTTP checks and complete authenticated browser E2E for cookie-backed sessions and Socket.IO.
3. Select and fund/approve a durable backup approach, then test restore and Vercel rollback.
4. Configure and test a verified Nexus Resend sender.
5. Process a controlled due mock publishing job and inspect its attempt history.
6. Capture final demo evidence and complete the official internship report.
