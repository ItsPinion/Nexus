# Nexus — Production operations and handover runbook

**Updated:** 19 December 2026  
**Production web:** https://nexus-web-green.vercel.app  
**Production API:** https://nexus-api-vert.vercel.app  
**Current release state:** The Vercel Production-target web/API deployments now use matching Clerk Development credentials for the hosted demo; both deployments are READY and HTTP/Neon smoke checks pass. This is not a Clerk Production configuration. A signed-in hosted browser flow remains to be verified. See [hosted demo verification](../evidence/phase-13-hosted-demo-check-2026-12-19.md).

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

## 3. Hosted Clerk Development demo mode

The project owner has chosen to use the Clerk Development instance for the hosted Vercel demo because no custom domain is available.

A mixed-instance configuration was found: the API's Production Vercel variables were Development keys (`pk_test_` / `sk_test_`), while the web's Production publishable key remained `pk_live_`. The web key was changed to the same Development publishable key as the API. Both Vercel projects were redeployed from the same `main` commit and reached READY.

Current non-secret configuration:

- Web Production `VITE_CLERK_PUBLISHABLE_KEY`: Development `pk_test_`.
- API Production `CLERK_PUBLISHABLE_KEY`: same Development `pk_test_`.
- API Production `CLERK_SECRET_KEY`: Development `sk_test_`; server-side only.
- Web `VITE_API_URL`: blank, so HTTP uses the same-origin `/api` rewrite.
- Web `VITE_SOCKET_URL`: `https://nexus-api-vert.vercel.app`.
- API `WEB_ORIGIN`: `https://nexus-web-green.vercel.app`.

The public browser bundle now embeds the Development Frontend API host `main-sawfly-3461.clerk.accounts.dev`.

Live smoke checks after redeployment returned HTTP 200 for web `/`, `/login`, `/register`, API `/health` and Neon-backed `/health/ready`. Unauthenticated profile/conversation requests returned the expected 401 `UNAUTHENTICATED`. No Vercel runtime error clusters were returned in the selected 30-minute window.

**Important:** Vercel labels this deployment target Production, but the Clerk instance is Development. Clerk states that Development instances have a relaxed security posture and are not suitable for production workloads. This setup is only for the hosted demo/test environment. Do not use it for real production users or describe it as a Clerk Production release.

A real Clerk Production instance still requires a domain controlled by the project owner and the DNS records supplied by Clerk. Official guides:

- https://clerk.com/docs/guides/development/deployment/production
- https://clerk.com/docs/guides/development/deployment/vercel
- https://clerk.com/docs/guides/development/managing-environments

The current HTTP smoke checks do not prove a signed-in browser journey. Keep the authenticated sign-in, verified-email linking, profile persistence, session restore/logout, REST and Socket.IO checks open until run against the hosted demo. See [the evidence report](../evidence/phase-13-hosted-demo-check-2026-12-19.md).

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