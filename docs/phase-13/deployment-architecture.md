# Phase 13 — Deployment architecture and current status

**Updated:** 19 December 2026  
**Repository:** `ItsPinion/Nexus`, branch `main`  
**Current status:** Web and API are deployed on Vercel and the API reaches Neon. Clerk authentication code and migration 0011 are deployed. The Production Clerk Frontend API hostname is not supportable with the project's current Vercel-only domain; the Production browser is currently stuck restoring its Clerk session. See [current Production status](current-production-status-2026-12-19.md).

## 1. Production resources

| Component | Resource | Configuration |
| --- | --- | --- |
| Web | `nexus-web` — https://nexus-web-green.vercel.app | Vite/React SPA, root `apps/web`, Node.js 22 |
| API | `nexus-api` — https://nexus-api-vert.vercel.app | Hono HTTP API and Socket.IO function, root `apps/api`, Node.js 22 |
| Database | Neon project `nexus`, PostgreSQL 17, Singapore | Drizzle ORM; one `main` branch and database `nexus` |
| Worker trigger | GitHub Actions `.github/workflows/nexus-publishing-worker.yml` | Authenticated five-minute trigger to the API publishing endpoint |

The latest reviewed Production deployments were built from `main` commit `2006eba0b1d36336347aa0f4a7fa8fac7177c30d`:

- Web: `dpl_AfirkjRFmQorTbxhH3E11ajxrFXw`, Production alias `nexus-web-green.vercel.app`.
- API: `dpl_83XjTpi2B9pzPis5GPXNyibkPtvP`, Production alias `nexus-api-vert.vercel.app`.

The deployment records were READY. Subsequent commits in this documentation update do not change application source.

## 2. HTTP and realtime routing

The browser sends HTTP API requests to the web origin:

`https://nexus-web-green.vercel.app/api/*`

The web project's `apps/web/vercel.json` rewrites this prefix to:

`https://nexus-api-vert.vercel.app/api/*`

The frontend `VITE_API_URL` is intentionally empty in Production so requests stay same-origin. Keep it empty unless the cookie and origin model is deliberately redesigned and tested.

Socket.IO connects directly to `https://nexus-api-vert.vercel.app/api/socket-io` using the Clerk session token in its handshake and the configured exact `WEB_ORIGIN`. The direct API origin is used for Socket.IO only; do not use it as the browser HTTP base.

Unauthenticated `GET /api/v1/users/me` through the web rewrite returns HTTP 401 `UNAUTHENTICATED`. That is expected and proves the request reaches Hono. It is not evidence of an authenticated Clerk flow.

## 3. Database and migrations

The API uses the Neon pooled runtime endpoint through `DATABASE_URL`. The Socket.IO Postgres adapter uses `DATABASE_URL_DIRECT` with the restricted runtime role for LISTEN/NOTIFY. Drizzle migrations use `MIGRATION_DATABASE_URL` with the separate owner role from a trusted migration environment. No connection string belongs in the frontend project or documentation.

Migration `0011_clerk_auth` is applied and journaled in Production. It adds nullable unique `users.clerk_user_id` and relaxes the `password_hash` NOT NULL constraint for new Clerk-provisioned users. It preserves existing users, password hashes, legacy sessions and the password-reset-token table.

The last read-only Production aggregate query returned six user rows, zero Clerk-linked rows, six rows awaiting Clerk linking, six preserved password hashes, twelve legacy session rows and zero password-reset-token rows. Do not reset, seed or clean up Production data during routine release work. Synthetic test identities remain pending explicit owner approval for deletion.

## 4. Clerk configuration and current blocker

The frontend bundle uses `VITE_CLERK_PUBLISHABLE_KEY`; the API uses a matching `CLERK_PUBLISHABLE_KEY` and server-side `CLERK_SECRET_KEY`. All three values must come from the same Clerk instance and environment. Never expose `CLERK_SECRET_KEY` in the web project or a `VITE_*` variable.

The Production web bundle's live publishable key decodes to the Frontend API hostname `clerk.nexus-web-green.vercel.app`. The project owner confirmed that no custom domain is owned or available for Nexus. The web Vercel project currently has only its `nexus-web-green.vercel.app` project domain.

Clerk's current Production deployment guide requires a domain the owner controls and the ability to add DNS records. Its Vercel guide explicitly says a `*.vercel.app` hostname cannot be used as a Clerk Production domain. See:

- https://clerk.com/docs/guides/development/deployment/production
- https://clerk.com/docs/guides/development/deployment/vercel
- https://clerk.com/docs/guides/development/managing-environments

The Production page supplied on 19 December remains on “Restoring your workspace / Checking your secure session…”. Clerk initialization is the current suspected failure point: the React auth provider waits for Clerk's `isLoaded` state before attempting the authenticated profile request. No browser console/network trace was captured, so the exact failed request remains unconfirmed.

Do not describe the current Production auth flow as verified. Do not substitute Development keys in the Production Vercel environment and call it a Production setup. Clerk states that Development instances have a relaxed security posture and are not suitable for production workloads. Development credentials remain appropriate for local development and controlled Preview/test deployments.

## 5. Worker and email

The scheduled workflow calls authenticated `POST /internal/publishing`. Manual run #23 returned HTTP 200 with `processed: 0`, verifying endpoint invocation/authentication but not a nonzero scheduled processing result. A separate controlled mock due-job run completed successfully with one persisted successful attempt.

Clerk handles sign-up verification and authentication-related recovery email. Nexus does not need `RESEND_API_KEY` or `MAIL_FROM` for Clerk auth flows. Resend may be added only for separate non-authentication transactional email.

No live social-provider OAuth, live provider metrics or real social publishing is claimed. Current social accounts, metrics and publishing remain deterministic mock features.

## 6. Recovery and accepted risks

The project owner waived a separately managed backup/restore workflow. This is an accepted operational risk; no independent retained backup is claimed. Neon Free's short point-in-time history is not a full disaster-recovery guarantee. Vercel code rollback does not reverse database changes.

Migration 0011 is additive and retains legacy auth data. Any later destructive data/schema cleanup must be a separate reviewed and explicitly approved change.

Presence, typing and the initial rate-limit state are process-local. Multi-replica shared coordination and production-scale load guarantees are not claimed.

## 7. Current release gates

- [x] Merge Clerk migration and Phase 1/Phase 13 documentation PRs into `main`.
- [x] Apply migration 0011 and verify that legacy auth data remains preserved.
- [x] Deploy web and API to Vercel Production; verify both deployment records reach READY.
- [x] Verify web root/login routes, API liveness/readiness and same-origin unauthenticated API routing.
- [x] Synchronize worker secrets and verify a controlled mock due-job processing outcome.
- [ ] Provide a supported Clerk Production domain and configure Clerk DNS, or keep Production Clerk authentication explicitly blocked.
- [ ] Capture a successful Production Clerk initialization and authenticated `/api/v1/users/me` request.
- [ ] Verify existing Nexus account linking by verified primary email, profile persistence, session restoration/logout, authenticated REST and Socket.IO/chat.
- [ ] Capture sanitized final walkthrough evidence.
- [ ] Complete the academic report after obtaining the official department template and requirements.

Phase 1 also remains in progress until external department/project-head approvals and official report inputs are recorded.