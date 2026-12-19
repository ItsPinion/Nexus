# Nexus — Production and hosted demo status

**Originally prepared:** 19 December 2026

**Release addendum:** 20 December 2026
**Repository:** `ItsPinion/Nexus`  
**Branch:** `main`  
**Status (19 December 2026, latest):** The web and API are deployed on Vercel and Neon readiness passes. Both Vercel Production-target environments now use the same Clerk Development instance for the hosted demo; web/API redeployments are READY. This resolves the mixed-key configuration that caused the previous startup issue. The hosted signed-in browser flow has not yet been independently verified. This is a hosted demo/test setup, not Clerk Production authentication.

## 1. Git and release baseline

The following pull requests are already merged into `main`:

| PR  | Change                                      | Merge commit                               |
| --- | ------------------------------------------- | ------------------------------------------ |
| #1  | Clerk authentication migration              | `b445becad81ebd44146e1526ebc773cafdc725e7` |
| #2  | Phase 1 requirements and technical baseline | `5394fdab34755ea358eeda00c47ddff363489606` |
| #3  | Phase 13 production handover documentation  | `f05c51e1d80c03ceff51339193ee0037bc05d4bf` |

There were no open pull requests at the time of this review. The repository still contains historical branches named `docs/phase-1-technical-review`, `feat/clerk-auth-migration` and `phase-13-production-readiness`. Their related PRs are merged; these branch refs are not additional open changes and must not be merged blindly.

The documentation baseline before this pass was `2006eba0b1d36336347aa0f4a7fa8fac7177c30d`.

## 2. Production topology

| Component      | Resource                                               | Current state                                                                                                                                  |
| -------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Web            | https://nexus-web-green.vercel.app                     | Vercel Production deployment READY                                                                                                             |
| API            | https://nexus-api-vert.vercel.app                      | Vercel Production deployment READY                                                                                                             |
| Database       | Neon PostgreSQL 17, project `nexus`, Singapore         | API readiness check previously returned database OK                                                                                            |
| HTTP routing   | Web-origin `/api/*` rewrite to the API                 | Verified; unauthenticated protected route returns expected 401                                                                                 |
| Realtime       | Socket.IO at API `/api/socket-io`                      | Authentication middleware has been reached by unauthenticated/invalid-token probes; authenticated Production user flow remains unverified      |
| Scheduled work | GitHub Actions calls authenticated publishing endpoint | Manual run #23 returned HTTP 200 with `processed: 0`; a controlled mock due-job run separately completed with one persisted successful attempt |

The latest verified Production deployments for this review were built from `main` commit `2006eba0b1d36336347aa0f4a7fa8fac7177c30d`:

- Web: `dpl_AfirkjRFmQorTbxhH3E11ajxrFXw`, alias `nexus-web-green.vercel.app`.
- API: `dpl_83XjTpi2B9pzPis5GPXNyibkPtvP`, alias `nexus-api-vert.vercel.app`.

The web project's `VITE_API_URL` is intentionally blank. Browser HTTP requests use the same-origin `/api/*` rewrite. `VITE_SOCKET_URL` points directly to the API origin for Socket.IO. Do not change the HTTP base to the API hostname without re-evaluating cookie/origin behavior.

## 3. Database and migration state

Production migration `0011_clerk_auth` is applied and recorded in Drizzle's migration journal. It:

- Adds nullable, unique `users.clerk_user_id`.
- Makes the legacy `password_hash` column nullable so Clerk-provisioned users can be created.
- Does not delete existing user rows, password hashes, legacy session rows or the password-reset-token table.

The last read-only Production count returned:

| Metric                                        | Count |
| --------------------------------------------- | ----: |
| Nexus users                                   |     6 |
| Users linked to a Clerk identity              |     0 |
| Users awaiting Clerk linking                  |     6 |
| Existing users with a preserved password hash |     6 |
| Legacy session rows                           |    12 |
| Password-reset-token rows                     |     0 |

No Production user/profile/session data was modified during this review. Synthetic test identities remain; deletion requires separate explicit approval.

## 4. Current Production authentication observation

On 19 December 2026, the project owner supplied a screenshot from the Production web origin showing the app indefinitely displaying:

> Restoring your workspace — Checking your secure session…

The browser address bar showed `nexus-web-green.vercel.app`.

The deployed frontend source waits for Clerk's `isLoaded` state before continuing. When Clerk reports a signed-in user, the frontend then requests `GET /api/v1/users/me` with a Clerk bearer token. The profile request is downstream of Clerk initialization and token acquisition.

The following checks were performed:

| Check                                  | Result                                        | Interpretation                                                                                     |
| -------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Production web deployment              | READY                                         | Vercel deployment is available                                                                     |
| Production API deployment              | READY                                         | API deployment is available                                                                        |
| Web `/api/v1/users/me` without a token | HTTP 401 `UNAUTHENTICATED`                    | Same-origin rewrite reaches Hono; this is the expected protected-route response                    |
| Browser authentication screenshot      | Spinner remains visible                       | Clerk/session restoration did not complete in the observed browser session                         |
| API runtime errors                     | None returned in the selected one-hour window | No matching API runtime error cluster was observed                                                 |
| Authenticated browser profile request  | Not observed in the selected logs             | The screenshot does not demonstrate that the frontend reached the authenticated profile-fetch step |

The earlier report of a successful sign-in was owner-reported and not supported by an automated trace. The later Production screenshot shows the app stuck on restoration; therefore Production Clerk authentication is reopened and must not be marked verified.

A previously shared Account ID from a `localhost` session is local-environment evidence. It must not be compared with the Production database as though it came from the Production API.

## 5. Clerk Frontend API domain blocker

The live web JavaScript bundle contains a Production `pk_live_` publishable key. Decoding the public key's embedded Frontend API hostname returns:

`clerk.nexus-web-green.vercel.app`

The project owner confirmed that they do not own or have a custom domain for Nexus. The Vercel web project has only the `nexus-web-green.vercel.app` project domain attached.

Clerk's official deployment documentation states that a Production instance requires a domain the owner controls and the ability to add DNS records. Clerk's Vercel guide explicitly says a `*.vercel.app` hostname cannot be used as the Production domain because the owner cannot add the required DNS records:

- [Clerk — Deploy your app to Production](https://clerk.com/docs/guides/development/deployment/production)
- [Clerk — Deploying to Vercel](https://clerk.com/docs/guides/development/deployment/vercel)
- [Clerk — Development and Production instances](https://clerk.com/docs/guides/development/managing-environments)

**Conclusion:** The current Production Clerk Frontend API configuration is not supported by the domain setup available to the project. This is the leading explanation for the observed session-restoration failure. No live browser console or Clerk network trace was available, so the precise failing network request has not been independently captured.

Do not replace Production credentials with Development credentials and describe the result as production authentication. Clerk documents Development instances as having a relaxed security posture and not being suitable for production workloads. Development keys may be used for local development and controlled Preview/testing environments.

## 6. Verification evidence and boundaries

- The isolated PostgreSQL 17 API integration suite passed **43/43 tests**. It covers identity linking rules and chat/API behavior using a deterministic test authenticator. It is not a live Clerk Production test.
- A local Chromium Clerk journey previously passed **10/10 tests**. This is local test-instance evidence, not Production evidence.
- The earlier **34/34 Production browser E2E** run used the legacy authentication implementation before the Clerk cutover. It is not evidence of Clerk Production behavior.
- Production web/API health, readiness and same-origin unauthenticated API routing have been verified.
- Live authenticated Production account linking, profile persistence, session restoration/logout, and authenticated Socket.IO/chat have not been verified.

## 7. Remaining work

1. Choose a supported authentication deployment target. For a Clerk Production instance, obtain a domain the project owner controls and configure the DNS records supplied by Clerk. Without one, keep Clerk Production authentication blocked rather than claiming it is operational.
2. Configure the web publishable key and API publishable/secret keys from the same Clerk instance and environment. Redeploy the affected projects after changing Vercel environment variables.
3. Verify Clerk initialization in the deployed browser, then verify a valid authenticated `/api/v1/users/me` request.
4. Verify verified-primary-email linking of an existing Nexus account, preserving its original Nexus UUID and role.
5. Verify profile update/persistence, refresh/session restoration, sign-out, authenticated REST access and Socket.IO/chat delivery.
6. Capture sanitized browser/network evidence and update E-049/E-050 in the evidence register.
7. Complete the final application walkthrough and finish the academic report only after obtaining the department's official template, formatting rules and submission deadline. Phase 1 stakeholder approvals remain external dependencies.

## 8. Accepted decisions and out-of-scope items

- The project owner waived a separately managed backup/restore workflow. This is an accepted operational risk; no independent retained backup is claimed.
- Clerk handles sign-up verification and authentication-related recovery email. A Nexus Resend sender is not required for Clerk authentication flows.
- Social account connections, metrics and publishing remain deterministic mock-provider features. No live social OAuth or real publishing is claimed.
- Existing legacy auth rows/tables are retained. Any future destructive cleanup requires a separately reviewed change and explicit approval.
- Presence and typing state and initial rate-limit state are process-local; multi-instance shared coordination is not claimed.

## 9. Hosted Vercel demo correction and live verification — 19 December 2026

The project owner chose to use Clerk Development credentials for the Vercel-hosted demo so the project can continue without purchasing a custom domain. Inspection found that the API's Production Vercel environment already had the Development key pair, but the web project's Production `VITE_CLERK_PUBLISHABLE_KEY` still contained the previous live key. The mixed-instance configuration was the concrete mismatch.

The web Production publishable key was updated to the exact Development publishable key already configured on the API. The deployed bundle was then inspected and confirmed to contain a `pk_test_` key whose Frontend API host is `main-sawfly-3461.clerk.accounts.dev`.

Both projects were redeployed from `main` commit `335070b61c7c9250cfbec0c5c53a1cb1273663d8`:

- Web deployment `dpl_6iuAoVn9sLGFsVkHEoUck1WzGZvh`: READY, alias `nexus-web-green.vercel.app`.
- API deployment `dpl_4dqxxaZRdNxDahCEEQzML4K7XLxG`: READY, alias `nexus-api-vert.vercel.app`.

Live smoke results after redeployment:

| Check                                         | Result                                     |
| --------------------------------------------- | ------------------------------------------ |
| Web `/`, `/login`, `/register`                | HTTP 200                                   |
| API `/health`                                 | HTTP 200                                   |
| API `/health/ready`                           | HTTP 200; Neon database `ok`               |
| Same-origin profile route without token       | HTTP 401 `UNAUTHENTICATED` (expected)      |
| Same-origin conversations route without token | HTTP 401 `UNAUTHENTICATED` (expected)      |
| Vercel runtime error summary                  | No errors in the selected 30-minute window |

The web HTTP base remains blank to preserve the same-origin `/api/*` rewrite. Socket.IO uses `https://nexus-api-vert.vercel.app`; the API's `WEB_ORIGIN` remains `https://nexus-web-green.vercel.app`.

**Important distinction:** Vercel's deployment target is named Production, but its Clerk credentials now point to the Clerk Development instance. It is a hosted demo/test environment. Clerk documents Development instances as having a relaxed security posture and not being suitable for real production workloads. Do not use this configuration for real users or represent it as Clerk Production. A real Clerk Production rollout still requires an owner-controlled domain and the DNS configuration Clerk supplies.

The smoke checks above do not constitute an authenticated browser test. A signed-in run is still required to verify Clerk initialization, verified-email account linking, profile persistence, session restoration/logout and authenticated Socket.IO/chat. The previous E-049 screenshot is historical evidence of the mixed-key session-restoration failure before this correction. E-050 records the post-correction infrastructure smoke and its limits.

## 10. v1.0.0 release disposition — 20 December 2026

Nexus v1.0.0 is released for the user-approved hosted MVP/demo scope. This release decision accepts the environment and feature boundaries already described in this report; it does not reclassify unverified behavior as verified.

The current hosted state was rechecked against the release baseline:

- Frontend Vercel deployment: READY, Production target.
- API Vercel deployment: READY, Production target.
- Both deployments use the same consolidated main commit.
- Web root returns HTTP 200.
- API /health returns HTTP 200.
- API /health/ready returns HTTP 200 and reports database ok.
- GitHub CI and Secret Scan succeeded on the consolidated main baseline.
- An invalid Socket.IO token is rejected with UNAUTHENTICATED.

**Release classification:** Hosted MVP/demo. The Clerk instance is Development, not Clerk Production. Authenticated hosted-browser acceptance, live social-provider APIs, multi-instance presence/rate limiting and a separately managed backup service are not part of the v1.0.0 acceptance scope. Existing verification boundaries remain in force: local deterministic integration tests do not prove a real hosted Clerk session or live social publishing.

The academic internship report and external department approvals remain separate from the software release. No Production user data, credentials or schema were changed as part of the v1.0.0 documentation/versioning work.

See [the v1.0.0 release record](../release-v1.0.0.md) for the release scope, test evidence and tag details.
