[Reading 135 lines from start (total: 135 lines, 0 remaining)]

# Nexus — Production operations and handover runbook

**Updated:** 18 December 2026  
**Production code baseline:** main at 5394fdab34755ea358eeda00c47ddff363489606  
**Status:** Core web/API/database deployment is live. Authenticated Production browser E2E has passed 34/34 checks. Durable disaster recovery and the GitHub Actions worker credential mismatch remain release gates.

## 1. Production topology

| Component           | Production resource                                                   | Operational role                                                          |
| ------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Web                 | https://nexus-web-green.vercel.app                                    | Vite/React SPA and same-origin HTTP API proxy                             |
| API                 | https://nexus-api-vert.vercel.app                                     | Hono HTTP API and Socket.IO function                                      |
| Database            | Neon project nexus, PostgreSQL 17, Singapore                          | Persistent application state                                              |
| Scheduled publisher | GitHub Actions workflow .github/workflows/nexus-publishing-worker.yml | Authenticated five-minute trigger to the API internal publishing endpoint |
| Email               | Resend                                                                | Not production-ready; no verified Nexus sender is available               |

The API's normal database queries use the pooled Neon DATABASE_URL. Socket.IO LISTEN/NOTIFY uses the direct runtime role URL in DATABASE_URL_DIRECT. Schema migrations use the direct owner-role URL in MIGRATION_DATABASE_URL, supplied only to the trusted migration environment. Never put a database URL or secret in the web project.

The browser HTTP client must use /api/* on the web origin. Vercel rewrites that path to the API project. Socket.IO uses VITE_SOCKET_URL and connects directly to the API's /api/socket-io function. Keep those paths separate.

## 2. Release procedure

1. Review the pull request, migration diff, runtime changes, environment-variable changes, and current open Phase 13 gates.
2. Require repository CI and secret-scan workflows to pass on the exact commit being released.
3. Before a database migration, establish a current recovery point under the approved backup policy. Confirm how the new application version behaves with both old and new schemas.
4. Apply migrations once from the trusted release environment with corepack pnpm db:migrate and MIGRATION_DATABASE_URL. Do not run migrations automatically on each API invocation.
5. Deploy the API and web project from the reviewed Git commit. Keep the frontend HTTP API base empty so it uses the same-origin /api rewrite; retain the direct API URL only for VITE_SOCKET_URL.
6. Verify the production endpoints in section 3. Then run authenticated browser journeys with a dedicated test account.
7. Only enable password-reset email after a Nexus sender domain is verified in Resend and the production API has RESEND_API_KEY and MAIL_FROM.
8. Verify a real due mock publishing job in a controlled test account. A scheduled invocation that returns processed: 0 proves endpoint authentication and invocation only.
9. Capture commit, deployment IDs, test output, browser screenshots and any remaining limitations in the evidence register.

Never reset or seed the production database with development fixtures. Do not merge a migration that drops or rewrites production identity data without an approved backup, tested mapping, cutover rehearsal and rollback plan.

## 3. Production smoke checks

Run from a shell with network access:

- curl -fsS https://nexus-web-green.vercel.app/
- curl -fsS https://nexus-web-green.vercel.app/login
- curl -fsS https://nexus-api-vert.vercel.app/health
- curl -fsS https://nexus-api-vert.vercel.app/health/ready
- curl -i https://nexus-web-green.vercel.app/api/v1/users/me

Expected behavior:

- Web root and login page: HTTP 200.
- API /health: HTTP 200 (liveness).
- API /health/ready: HTTP 200 with database status ok.
- Unauthenticated /api/v1/users/me through the web proxy: HTTP 401 with the standard unauthenticated error. A 401 is expected; it demonstrates that the proxy reaches Hono rather than returning a Vercel 404.

A CORS OPTIONS preflight from the web origin to the API was also verified as HTTP 204 with credential support and the exact configured origin. This is not a substitute for the authenticated browser cookie test.

## 4. Authentication and cookie topology

Both production front-end and API hostnames use separate .vercel.app registrable sites. The Public Suffix List explicitly lists vercel.app as a private suffix. The legacy Nexus refresh cookie is HttpOnly, Secure in production and SameSite=Lax; Lax cookies are not sent on cross-site fetch requests. Production HTTP must therefore use the same-origin web proxy. Do not set the web project's production VITE_API_URL to the API hostname. Use the direct API hostname only for Socket.IO.

The Production VITE_API_URL value was corrected to blank on 18 December 2026 to select same-origin routing. The web deployment was redeployed from the current main commit; its final state and alias verification must be appended to the smoke evidence before closing this item.

The currently deployed main code uses the existing Nexus authentication implementation. Clerk credentials are present in Vercel project configuration, but they do not mean the Clerk migration is live on Production. The separate draft Clerk migration PR (#1) includes a database migration that removes legacy password/session/reset-token fields and tables. Do not merge or promote that migration until:

- production backup and restore are tested and retained;
- existing-account mapping by verified primary email is validated against a safe copy of production data;
- the forward migration is tested against a sanitized production-shaped database;
- a backward-compatible cutover/rollback strategy is rehearsed; and
- authenticated browser E2E passes on its preview deployment and then on a controlled production rollout.

A local browser check on the developer machine loaded ClerkJS 6.50.1 with no page errors. That does not prove what a protected Vercel Preview deployment or the Production Clerk instance loads. On the actual affected browser page, inspect window.Clerk?.version and compare it with the minimum ClerkJS version configured for that Clerk instance. Do not treat a React-wrapper version as proof of the runtime bundle version.

## 5. Database recovery posture

The live Neon project currently reports:

- Free plan, PostgreSQL 17, region aws-ap-southeast-1.
- Main branch is ready, but not protected.
- Point-in-time history retention is 21,600 seconds (six hours).
- No current manual snapshots and no scheduled snapshot entries.
- All 11 committed Drizzle migrations are present in the migration journal.
- Twelve application tables are present in public, plus drizzle.__drizzle_migrations.

On this plan, scheduled snapshots are unavailable, only one manual snapshot is allowed, and manual snapshot storage is charged separately. The project also rejects branch protection on the Free plan. The successful isolated snapshot/restore test recorded on 11 December used a temporary snapshot and branch that expired on 12 December; it is historical test evidence, not a currently retained backup.

Before treating production as release-ready, choose and approve one durable approach:

- upgrade the Neon plan to a tier that supports the required history window, scheduled snapshots and branch protection; or
- implement encrypted, automated, off-site logical backups with an explicit retention policy, access control, integrity checks and restore drills.

Then rehearse recovery into a separate branch/database, verify schema and representative data, measure recovery time, and document who can authorize a production branch swap. Never finalize a restore over production during a routine rehearsal.

Vercel code rollback does not roll back PostgreSQL schema or data. Use expand/contract migrations and keep old/new application versions compatible during a rollout. Database restore and Vercel rollback are separate operations.

## 6. Publishing worker

The GitHub Actions workflow is configured for a five-minute schedule. Its latest observed run (#18, 18 December 2026 at 15:22:43 UTC) failed because the internal endpoint returned HTTP 401 on all three retries. A controlled request made with the Vercel API Production WORKER_SECRET returned HTTP 200 with processed: 1 at 15:55:02 UTC. Neon confirmed that the synthetic job reached succeeded with attempts=1 and one successful publishing_attempts record. The API worker is functional, but the GitHub Actions NEXUS_WORKER_SECRET does not match the Vercel Production WORKER_SECRET. Update the repository secret in GitHub Settings → Secrets and variables → Actions to exactly match the Vercel API Production value; do not print either value in logs or commit it.

The Production E2E used an isolated mock social account. The provider explicitly reported liveApi=false and publishing=false; no real social network was contacted. To close the remaining worker gate:

1. Synchronise GitHub Actions NEXUS_WORKER_SECRET with Vercel API Production WORKER_SECRET.
2. Trigger or wait for one workflow run and confirm the endpoint returns success rather than 401.
3. Confirm a controlled due mock job reaches its expected terminal state and publishing_attempts contains the attempt outcome.
4. Keep live provider OAuth and real publishing outside this release scope.

Do not create a due job using a real user's content or send content to a live provider as a smoke test.

## 7. Email delivery

The production API currently has no RESEND_API_KEY or MAIL_FROM. The connected Resend account contains no verified Nexus sender domain; its only listed domain is failed and belongs to a different project. Do not reuse it.

Before enabling password-reset email:

1. Choose a domain controlled by the project owner.
2. Add and verify it in Resend using the provider's DNS records.
3. Configure the production API secrets RESEND_API_KEY and MAIL_FROM.
4. Redeploy the API and send a password-reset test to a project-controlled test mailbox.
5. Verify the email delivery status and reset flow end to end. Never request or record the actual API key in a report.

## 8. Vercel limits and monitoring

The Vercel projects use the Hobby plan. Current Node.js Fluid Function limits cap function execution at 300 seconds. A historical API runtime-error group contained four /api/socket-io timeout entries associated with a Preview deployment on feat/clerk-auth-migration, not the current Production deployment. Do not record those entries as a confirmed Production incident. Keep Socket.IO clients reconnectable and restore conversation state after reconnect.

Hobby runtime-log retention is limited; an attempted query beyond the available window was rejected. The 18 December 30-minute warning/error query returned no entries for either project. This limited observation is not a continuous monitoring or availability guarantee.

## 9. Remaining handover items

- [x] Authenticated Production browser E2E: registration/login, HttpOnly refresh cookie, rotation, logout revocation, chat, persisted message history and Socket.IO reconnect.
- [ ] Synchronise GitHub Actions NEXUS_WORKER_SECRET with Vercel API Production WORKER_SECRET and verify a scheduled/manual workflow run.
- [ ] Verify and retain a durable backup policy; rehearse restore and Vercel rollback separately.
- [ ] Obtain a verified Nexus Resend sender and test password-reset delivery.
- [x] Process a controlled due mock publishing job and verify its persisted successful attempt record through the authenticated worker endpoint.
- [ ] Approve cleanup of the three synthetic E2E test identities and associated test-only production records.
- [ ] Capture a production walkthrough and sanitized screenshots.
- [ ] Complete README setup/user/developer handover notes.
- [ ] Obtain the department's official internship report template, formatting rules and deadline; complete and proofread the report against evidence and approved internship records.

Phase 13 remains in progress until the release and handover gates above are satisfied. Phase 1 external approval/report inputs remain a separate open dependency.

[executed on device: prottoy-pc (e2d79a0a-6a9d-46e8-bde9-bb02e51fa3f3)]