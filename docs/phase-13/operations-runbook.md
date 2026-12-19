[Reading 135 lines from start (total: 135 lines, 0 remaining)]

# Nexus — Production operations and handover runbook

**Updated:** 18 December 2026  
**Production code baseline:** main at 5394fdab34755ea358eeda00c47ddff363489606  
**Status (19 December 2026):** Clerk migration PR #1 has been merged to `main` as `b445bec`. Production migration 0011 was applied and recorded in Drizzle's journal; the API and web deployments from that commit are both `READY`. Production `/health`, `/health/ready`, web `/` and `/login` returned HTTP 200. GitHub CI #46 and Secret Scan #107 passed. The existing-auth Production E2E result (34/34) is historical and does not validate Clerk. The project owner subsequently confirmed successful Production Clerk sign-in on 19 December. Existing-user identity linking and downstream session/profile/realtime checks remain separately tracked.

## 1. Production topology

| Component           | Production resource                                                   | Operational role                                                          |
| ------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Web                 | https://nexus-web-green.vercel.app                                    | Vite/React SPA and same-origin HTTP API proxy                             |
| API                 | https://nexus-api-vert.vercel.app                                     | Hono HTTP API and Socket.IO function                                      |
| Database            | Neon project nexus, PostgreSQL 17, Singapore                          | Persistent application state                                              |
| Scheduled publisher | GitHub Actions workflow .github/workflows/nexus-publishing-worker.yml | Authenticated five-minute trigger to the API internal publishing endpoint |
| Authentication email | Clerk | Clerk-managed sign-up verification and password-reset delivery; no Nexus Resend integration required |

The API's normal database queries use the pooled Neon DATABASE_URL. Socket.IO LISTEN/NOTIFY uses the direct runtime role URL in DATABASE_URL_DIRECT. Schema migrations use the direct owner-role URL in MIGRATION_DATABASE_URL, supplied only to the trusted migration environment. Never put a database URL or secret in the web project.

The browser HTTP client must use /api/* on the web origin. Vercel rewrites that path to the API project. Socket.IO uses VITE_SOCKET_URL and connects directly to the API's /api/socket-io function. Keep those paths separate.

## 2. Release procedure

1. Review the pull request, migration diff, runtime changes, environment-variable changes, and current open Phase 13 gates.
2. Require repository CI and secret-scan workflows to pass on the exact commit being released.
3. Review the exact migration and confirm compatibility with both the current and new application versions. Owner decision (19 December 2026): no separate backup/restore workflow will be implemented. Treat lack of an independently managed recovery copy as an accepted project risk, not an open Phase 13 gate.
4. Apply migrations once from the trusted release environment with corepack pnpm db:migrate and MIGRATION_DATABASE_URL. Do not run migrations automatically on each API invocation.
5. Deploy the API and web project from the reviewed Git commit. Keep the frontend HTTP API base empty so it uses the same-origin /api rewrite; retain the direct API URL only for VITE_SOCKET_URL.
6. Verify the production endpoints in section 3. Then run authenticated browser journeys with a dedicated test account.
7. Clerk handles authentication-related email delivery. Do not add Resend credentials for Clerk sign-up verification or password-reset flows. Test these flows through the Clerk-managed authentication UI after cutover.
8. Verify a real due mock publishing job in a controlled test account. A scheduled invocation that returns processed: 0 proves endpoint authentication and invocation only.
9. Capture commit, deployment IDs, test output, browser screenshots and any remaining limitations in the evidence register.

Never reset or seed the production database with development fixtures. Migration 0011 is additive-only: it adds a nullable unique Clerk identity column and preserves existing user rows, password hashes, legacy sessions and reset-token tables. Do not add destructive legacy-data cleanup to this cutover.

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

Clerk migration PR #1 was merged to `main` on 19 December 2026. Production Vercel deployments `dpl_EbTFgkYU1vFbT2VdoeGmNDjLYoZD` (API) and `dpl_E7ywMcxsuy8vtXxr79LsfH8hGWZL` (web) both reached `READY` and restored aliases `nexus-api-vert.vercel.app` and `nexus-web-green.vercel.app`. Production migration 0011 is applied and recorded in `drizzle.__drizzle_migrations`. It adds nullable unique `users.clerk_user_id` and relaxes the legacy `password_hash` NOT NULL constraint so Clerk-created users can be provisioned. It preserves all six user rows, all twelve legacy session rows and existing password-hash values; the legacy tables remain. A post-migration aggregate query found six users awaiting Clerk linking and zero reset-token rows. The first Clerk sign-in links an existing Nexus account only through a verified Clerk primary email, preserving the Nexus UUID and role; new verified identities are provisioned as new Nexus users and duplicate claims are rejected. Production live smoke checks returned HTTP 200 for API `/health`, `/health/ready`, web `/` and `/login`; a real account sign-in and verification email check still requires a project-controlled mailbox. The owner has chosen not to implement a separate backup workflow; this remains an accepted operational risk. Legacy auth data cleanup is deferred and must be a separate reviewed change.

A local browser check on the developer machine loaded ClerkJS 6.50.1 with no page errors. That does not prove what a protected Vercel Preview deployment or the Production Clerk instance loads. On the actual affected browser page, inspect window.Clerk?.version and compare it with the minimum ClerkJS version configured for that Clerk instance. Do not treat a React-wrapper version as proof of the runtime bundle version.

## 5. Database recovery posture

The live Neon project currently reports:

- Free plan, PostgreSQL 17, region aws-ap-southeast-1.
- Main branch is ready, but not protected.
- Point-in-time history retention is 21,600 seconds (six hours).
- No current manual snapshots and no scheduled snapshot entries.
- All 11 committed Drizzle migrations are present in the migration journal.
- Twelve application tables are present in public, plus drizzle.__drizzle_migrations.

## Owner decision — backup posture (19 December 2026)

The project owner explicitly declined a separately managed backup/restore workflow. This is recorded as an accepted operational risk, not a pending release task. Neon Free currently provides six hours of point-in-time history and no scheduled snapshots; no independent retained snapshot is being claimed. Because Clerk migration 0011 is additive-only, the initial authentication cutover preserves the legacy auth columns and tables and does not require a destructive schema rollback. Do not represent this as a disaster-recovery guarantee. Any future destructive database cleanup must be separately reviewed and approved.

Vercel code rollback does not reverse PostgreSQL data changes. Keep the Clerk migration additive and backward-compatible for this release; defer destructive cleanup.

## 6. Publishing worker

The GitHub Actions workflow is configured for a five-minute schedule. The manual workflow dispatch on 19 December 2026 (run #23) completed successfully. Its authenticated POST returned HTTP 200 with `processed: 0`, confirming the GitHub Actions `NEXUS_WORKER_SECRET` now matches the Vercel API Production `WORKER_SECRET`. A controlled mock due-job execution had already been verified with one succeeded job and one persisted successful publishing attempt. The worker is operational; no real social provider was contacted.

The Production E2E used an isolated mock social account. The provider explicitly reported liveApi=false and publishing=false; no real social network was contacted. To close the remaining worker gate:

1. Synchronise GitHub Actions NEXUS_WORKER_SECRET with Vercel API Production WORKER_SECRET.
2. Trigger or wait for one workflow run and confirm the endpoint returns success rather than 401.
3. Confirm a controlled due mock job reaches its expected terminal state and publishing_attempts contains the attempt outcome.
4. Keep live provider OAuth and real publishing outside this release scope.

Do not create a due job using a real user's content or send content to a live provider as a smoke test.

## 7. Email delivery

Clerk manages authentication-related email delivery for the Clerk migration, including sign-up verification and password-reset messages. Nexus does not need a Resend sender, `RESEND_API_KEY` or `MAIL_FROM` for those flows. Verify the Clerk instance's email delivery configuration and test the sign-up verification and password-reset journeys in Preview and after Production cutover. Resend may be introduced later only if Nexus adds separate non-authentication transactional email features.

## 8. Vercel limits and monitoring

The Vercel projects use the Hobby plan. Current Node.js Fluid Function limits cap function execution at 300 seconds. A historical API runtime-error group contained four /api/socket-io timeout entries associated with a Preview deployment on feat/clerk-auth-migration, not the current Production deployment. Do not record those entries as a confirmed Production incident. Keep Socket.IO clients reconnectable and restore conversation state after reconnect.

Hobby runtime-log retention is limited; an attempted query beyond the available window was rejected. The 18 December 30-minute warning/error query returned no entries for either project. This limited observation is not a continuous monitoring or availability guarantee.

## 9. Remaining handover items

- [x] Authenticated Production browser E2E on the existing legacy-auth flow: registration/login, HttpOnly refresh cookie, rotation, logout revocation, chat, persisted message history and Socket.IO reconnect (34/34 checks). This is not Clerk Production evidence.
- [x] Synchronise GitHub Actions NEXUS_WORKER_SECRET with Vercel API Production WORKER_SECRET and verify a successful manual run (#23, 19 December 2026).
- [x] Process a controlled due mock publishing job and verify its persisted successful attempt record through the authenticated worker endpoint.
- [x] Record the owner's decision to waive separately managed backups; retain this as an accepted operational risk, not an outstanding gate.
- [x] Use Clerk-managed authentication email; no Nexus Resend sender is required.
- [x] Apply migration 0011, deploy the Clerk application to Production and verify web/API deployment readiness plus HTTP 200 for web `/`, `/login`, API `/health` and `/health/ready`.
- [x] Production Clerk login smoke test — project owner confirmed successful sign-in on 19 December 2026. Recorded as owner-reported; no automated trace or screenshot was supplied.
- [ ] Separately verify existing Nexus account linking through the verified Clerk primary email, profile persistence, logout/session restoration, authenticated API access and Socket.IO.
- [ ] Approve cleanup of the three synthetic E2E test identities and associated test-only production records.
- [ ] Capture a production walkthrough and sanitized screenshots.
- [ ] Complete README setup/user/developer handover notes.
- [ ] Obtain the department's official internship report template, formatting rules and deadline; complete and proofread the report against evidence and approved internship records.

Phase 13 remains in progress until the release and handover gates above are satisfied. Phase 1 external approval/report inputs remain a separate open dependency.
