# Phase 13 — Hosted Vercel demo verification with Clerk Development

**Date:** 19 December 2026  
**Repository:** `ItsPinion/Nexus`  
**Branch / commit:** `main` / `335070b61c7c9250cfbec0c5c53a1cb1273663d8`  
**Purpose:** Verify the deployed Vercel demo after aligning the web and API with the same Clerk Development instance.

## 1. Configuration correction

The API project's Vercel Production environment already contained Clerk Development credentials:

- `CLERK_PUBLISHABLE_KEY`: Development (`pk_test_`).
- `CLERK_SECRET_KEY`: Development (`sk_test_`).

The web project's Production `VITE_CLERK_PUBLISHABLE_KEY` still contained the old live key. That mismatch meant the browser and API were configured for different Clerk instances.

The web Production variable was updated to the exact same Development publishable key used by the API. The key's public Frontend API host is:

`main-sawfly-3461.clerk.accounts.dev`

No key values or server-side secrets are stored in this report.

Other checked environment settings:

| Setting | Verified value/state |
| --- | --- |
| Web `VITE_API_URL` | Empty; browser HTTP uses the same-origin proxy |
| Web `VITE_SOCKET_URL` | `https://nexus-api-vert.vercel.app` |
| API `WEB_ORIGIN` | `https://nexus-web-green.vercel.app` |
| API Clerk publishable key | Development instance |
| API Clerk secret key | Development instance; server-side only |

## 2. Redeployment

Both Vercel projects were redeployed from the same `main` commit:

| Project | Deployment | State | Production alias |
| --- | --- | --- | --- |
| Web | `dpl_6iuAoVn9sLGFsVkHEoUck1WzGZvh` | READY | `nexus-web-green.vercel.app` |
| API | `dpl_4dqxxaZRdNxDahCEEQzML4K7XLxG` | READY | `nexus-api-vert.vercel.app` |

The web build generated a new JavaScript bundle. Inspection of that deployed bundle confirmed that it now contains a `pk_test_` key and the Development Frontend API host listed above.

## 3. Live HTTP smoke results

All checks below were made against the Production aliases after the new deployments became READY.

| Check | Result | Interpretation |
| --- | --- | --- |
| Web root `/` | HTTP 200 | SPA is served |
| Web `/login` | HTTP 200 | Login route fallback works |
| Web `/register` | HTTP 200 | Registration route fallback works |
| API `/health` | HTTP 200 | API process is live |
| API `/health/ready` | HTTP 200, `database: ok` | API can reach Neon |
| Proxied `GET /api/v1/users/me` without a bearer token | HTTP 401 `UNAUTHENTICATED` | Expected authorization boundary; proxy reaches Hono |
| Proxied `GET /api/v1/conversations` without a bearer token | HTTP 401 `UNAUTHENTICATED` | Expected authorization boundary |

The API runtime error summary returned no errors in the selected 30-minute window. Runtime logs confirmed the current API deployment handled the health/readiness and protected-route requests. No authenticated profile request was produced by these unauthenticated smoke checks.

## 4. Existing automated verification

The following automated results were already recorded and remain relevant, but they are distinct from a signed-in browser check on the hosted Vercel demo:

- Isolated PostgreSQL 17 API/database integration suite: **43/43 passed**. Includes verified-email identity linking, duplicate-claim rejection, protected routes, Socket.IO authentication and chat behavior with deterministic test authentication.
- Local Chromium Clerk browser suite: **10/10 passed**. Local test-instance evidence, not a hosted Vercel session test.
- GitHub CI #65: **passed** on the documentation baseline commit; Phase 1 validator, migrations, workspace type-check/build, API/database tests and formatting passed.
- GitHub Secret Scan #132: **passed**.

## 5. Explicit verification boundary

This deployment is hosted under Vercel's Production environment, but it deliberately uses Clerk's **Development instance**. A Vercel Production deployment target does not convert a Clerk Development instance into Clerk Production.

The HTTP smoke checks and bundle inspection verify that both projects are now aligned on the Development instance and that the hosting/API/database paths are healthy. They do not prove a complete signed-in journey.

The following browser journeys still require a real browser session against `https://nexus-web-green.vercel.app`:

1. Clerk Development sign-in and session initialization.
2. First-time verified-primary-email mapping to the intended Nexus profile.
3. Profile load/update/reload persistence.
4. Browser session restoration and sign-out.
5. Authenticated REST profile and conversation requests.
6. Authenticated Socket.IO connection, direct/group messaging, receipts and reconnect.

Do not mark these items passed until a signed-in browser run produces evidence. The Playwright suite already contains these journeys and uses Clerk's short-lived testing sign-in tokens when the test instance and test identities are configured.

## 6. Demo-versus-production decision

Using the Clerk Development instance allows the Vercel-hosted demo to use its existing `*.vercel.app` hostnames without buying a domain. This is suitable as a controlled demonstration/test configuration only.

Clerk documents Development instances as having a more relaxed security posture and says they are not suitable for production workloads. They have a default 100-user limit. A real Clerk Production rollout still requires a domain the project owner controls and the DNS setup specified in Clerk's Production deployment guide.

Official references:

- [Clerk — Vercel deployment](https://clerk.com/docs/guides/development/deployment/vercel)
- [Clerk — Development and Production instances](https://clerk.com/docs/guides/development/managing-environments)
- [Clerk — Production deployment](https://clerk.com/docs/guides/development/deployment/production)

## 7. Data safety

This configuration and verification pass changed only the web project's Clerk publishable-key environment value and created new Vercel deployments. No database migration was run. No Production user, email, session, role, post, conversation or identity-link row was modified. No credentials or tokens were written to the repository or this report.

**Status:** Hosted Vercel demo configuration and infrastructure smoke checks are verified. Authenticated hosted-browser journeys remain open; the current deployment must be treated as a demo/test instance, not a Clerk Production authentication release.
