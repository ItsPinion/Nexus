# Nexus — Production operations and handover runbook

**Updated:** 19 December 2026  
**Production web:** https://nexus-web-green.vercel.app  
**Production API:** https://nexus-api-vert.vercel.app  
**Current release state:** Deployed infrastructure is available. Production Clerk session restoration is blocked by the current Frontend API domain configuration. See [current Production status](current-production-status-2026-12-19.md).

## 1. Pre-release checks

For every application release:

1. Review the source diff, database migration diff, environment changes and open release gates.
2. Confirm GitHub CI and Secret Scan pass on the exact commit being released.
3. Deploy the API and web projects from the same reviewed `main` commit.
4. Confirm both Vercel Production deployment records are READY.
5. Run the smoke checks in section 2.
6. Run authenticated user journeys only against the intended Clerk instance/environment; keep local, Preview and Production evidence distinct.
7. Record commit, deployment IDs, test outputs and limitations in `docs/evidence/README.md`.

Do not run migrations on every API invocation. Apply reviewed Drizzle migrations once from a trusted release environment using `MIGRATION_DATABASE_URL`.

## 2. Production smoke checks

Run from a shell with network access:

```bash
curl -fsS https://nexus-web-green.vercel.app/
curl -fsS https://nexus-web-green.vercel.app/login
curl -fsS https://nexus-api-vert.vercel.app/health
curl -fsS https://nexus-api-vert.vercel.app/health/ready
curl -i https://nexus-web-green.vercel.app/api/v1/users/me
```

Expected behavior:

- Web root and login return HTTP 200.
- API `/health` returns HTTP 200 (liveness).
- API `/health/ready` returns HTTP 200 and reports database readiness.
- Unauthenticated `/api/v1/users/me` through the web origin returns HTTP 401 `UNAUTHENTICATED`. That response is expected and proves the web rewrite reaches Hono.

A 401 from the protected profile endpoint is not an authenticated profile test. Never remove authorization merely to make this smoke request return 200.

## 3. Current Clerk Production blocker

The Production page supplied on 19 December displays “Restoring your workspace / Checking your secure session…” indefinitely.

The current frontend waits for Clerk's `isLoaded` before proceeding. After a signed-in identity and token are available, it requests the protected Nexus profile. The browser screenshot and the absence of an authenticated profile request in the selected API logs place the observed failure before the authenticated profile-fetch stage; a browser console/network trace is still needed to identify the exact failed call.

The Production bundle's `pk_live_` key embeds the Frontend API hostname `clerk.nexus-web-green.vercel.app`. The project owner has confirmed that no custom domain is available. Clerk's official [Production deployment guide](https://clerk.com/docs/guides/development/deployment/production) requires a domain the owner controls and DNS access. Clerk's [Vercel guide](https://clerk.com/docs/guides/development/deployment/vercel) says `*.vercel.app` cannot be used as a Clerk Production domain.

Operational rule:

- Do not mark Clerk Production sign-in as verified while this domain blocker remains.
- Do not replace Production live keys with Development keys and describe that as a production configuration.
- Local/Preview tests may use the Clerk Development instance with environment-scoped test credentials.
- Once a supported domain is available, configure the Clerk Frontend API DNS records from the Clerk dashboard, use matching keys in the web and API projects, redeploy and run the authenticated checks.

## 4. Authentication verification sequence

After Clerk initialization works in the intended environment:

1. Sign in with a verified primary email matching an existing Nexus user.
2. Request `GET /api/v1/users/me` and confirm HTTP 200 with the existing Nexus UUID and role.
3. Confirm the matching row has the expected Clerk ID; do not manually write the identity link.
4. Update the editable profile field and verify persistence after reload.
5. Verify Clerk session restoration and sign-out.
6. Connect authenticated Socket.IO at `/api/socket-io`; verify authorized conversation join, message send/receive, history, delivery/read receipts and reconnect.
7. Capture browser console/network evidence with tokens, cookies, emails and personal data redacted.

The API's identity mapping links an existing Nexus user only when Clerk reports a verified primary email that matches the existing account email. Unmatched verified identities are provisioned as new Nexus users; conflicting claims are rejected.

## 5. Database safety and rollback

Production migration 0011 is additive. It adds nullable unique `users.clerk_user_id` and makes `password_hash` nullable for new Clerk-provisioned users. It preserves existing password hashes, user rows, legacy session rows and the reset-token table.

The last read-only Production query found six users, zero Clerk-linked users, six awaiting linking, six preserved hashes, twelve legacy session rows and zero reset-token rows.

Never:

- Run `db:reset` or development seeding against Production.
- Delete synthetic Production identities without explicit owner approval.
- Manually set `clerk_user_id` to force a login.
- Drop legacy auth columns/tables as part of routine deployment.
- Put Neon connection strings or Clerk secret keys in frontend environment variables or documentation.

The project owner declined a separately managed backup/restore workflow. Treat this as an accepted risk, not as evidence that a tested independent recovery copy exists. Vercel rollback does not undo database migrations.

## 6. Worker operation

The GitHub Actions workflow runs the publishing endpoint on a five-minute schedule. Vercel Production `WORKER_SECRET` must match GitHub Actions `NEXUS_WORKER_SECRET`.

Manual workflow run #23 returned HTTP 200 with `processed: 0`; this proves invocation/authentication only. A separate controlled mock due-job run completed successfully with one persisted successful attempt. Do not use real user content or a live social provider for a worker smoke test.

No live social provider was contacted. Mock publishing is the release boundary.

## 7. Environment-variable ownership

| Variable | Project | Purpose |
| --- | --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Web | Browser publishable key; no secret value |
| `VITE_API_URL` | Web | Blank in Production to use same-origin `/api` rewrite |
| `VITE_SOCKET_URL` | Web | Direct API origin for Socket.IO |
| `CLERK_PUBLISHABLE_KEY` | API | Matching publishable key for token verification/config |
| `CLERK_SECRET_KEY` | API | Server-only Clerk Backend API credential |
| `WEB_ORIGIN` | API | Exact web origin accepted by CORS/auth policy |
| `DATABASE_URL` | API | Neon pooled runtime connection |
| `DATABASE_URL_DIRECT` | API | Neon direct runtime-role connection for Socket.IO LISTEN/NOTIFY |
| `MIGRATION_DATABASE_URL` | Trusted migration environment | Direct owner-role connection; never put on the frontend |
| `WORKER_SECRET` | API | Authenticated worker endpoint secret |

Never copy actual secret values into this runbook, commits, screenshots, tickets or chat.

## 8. Email, scope and handover

Clerk manages sign-up verification and authentication-related password recovery. No Nexus Resend sender is required for those flows. Resend is relevant only if Nexus adds separate transactional email features outside Clerk authentication.

Social accounts, metrics and publishing are deterministic mock-provider features. Presence, typing and initial rate limiting are process-local. Live provider OAuth, live metrics, real publishing, multi-node presence/rate limiting, E2EE and a formal security certification are not claimed.

Phase 13 remains in progress until Production Clerk authentication works under a supported domain, authenticated profile/chat journeys are recorded, and final demonstration evidence is captured. The academic report remains dependent on the department's official template, formatting instructions and deadline.