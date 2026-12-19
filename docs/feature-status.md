# Feature and Implementation Status

**Last reviewed:** 19 December 2026  
**Source baseline:** `main` commit `335070b61c7c9250cfbec0c5c53a1cb1273663d8`  
**Repository checks:** CI #65 passed (Phase 1 validator, migrations, workspace type-check/build and API/database tests); Secret Scan #132 passed on the documentation baseline commit. The hosted demo redeploy was built from the same application source; subsequent changes in this documentation refresh do not modify application code.  
**Interpretation:** *Implemented* means code exists. *Verified* means a documented test/check passed in the stated environment. Local, Preview and Production evidence are not interchangeable.

## Current release summary

- The React/Vite web application, Hono API, Socket.IO function and Neon PostgreSQL database are deployed to Vercel/Neon.
- Clerk authentication is merged into `main`; Production migration 0011 is applied and preserves the existing Nexus user records, password hashes, legacy sessions and reset-token table.
- The Vercel Production-target web and API environments now use the same Clerk Development instance for the hosted demo. The web publishable key was corrected to match the API key; both projects were redeployed and reached READY. Live web/API/Neon smoke checks pass. This is a hosted demo/test configuration, not Clerk Production.
- The local Clerk Chromium journey passed 10/10 and the isolated API suite passed 43/43. The hosted Vercel demo has not yet had its signed-in browser journey independently rerun; the current live check proves key alignment, route delivery and database readiness only.
- Live social-provider OAuth, provider metrics and real publishing are not part of this release; social account data and publishing remain mock-based.

## Authentication migration — 19 December 2026

- The frontend uses `@clerk/react`; the API verifies Clerk session tokens; Socket.IO uses the same Clerk identity.
- API identity mapping links an existing Nexus user only when the Clerk primary email is verified and matches the stored account email. Existing Nexus UUID, display name and role are retained. A new verified identity without a matching account is provisioned as a new Nexus user. Conflicting claims are rejected.
- Migration 0011 adds nullable unique `users.clerk_user_id` and makes `password_hash` nullable for newly provisioned Clerk users. It does **not** remove existing password hashes, user rows, legacy sessions or the password-reset-token table.
- The isolated PostgreSQL 17 API integration suite passed **43/43 tests**, including identity-linking rules, protected routes, Socket.IO authorization and chat integration. Deterministic test authentication is used; this is not a live Clerk Production token test.
- The local Chromium Clerk journey passed **10/10 checks**. This is local test-instance evidence, not Production E2E.
- Production web and API deployments reached READY; web routes and API health/readiness passed smoke checks. The Production browser screenshot later showed the session-restoration spinner. Authenticated Production profile/session/chat verification remains open.
- Clerk Development has a relaxed security posture and is only for local/controlled demo testing, not real production workloads. A later Clerk Production rollout still needs an owner-controlled domain and DNS records.

## Project foundation and platform

| Area | Implementation state | Verification / boundary |
| --- | --- | --- |
| GitHub repository | Main contains merged Clerk migration and Phase 1/13 documentation PRs | PRs #1, #2 and #3 merged; no open PRs at review |
| pnpm monorepo | Web, API, DB and shared packages | Frozen-lockfile install and workspace checks passed |
| React/Vite app | Routed workspace, auth pages, profile, planner, analytics, chat and responsive shell | Local browser and build evidence; Production Clerk startup remains blocked |
| Hono API | Protected user/profile, chat, social, content and publishing routes | API/database integration tests passed |
| Socket.IO | Authenticated messaging, presence, typing, receipts and reconnect behavior | Isolated integration tests passed; authenticated Production socket journey remains open |
| PostgreSQL/Drizzle | PostgreSQL 17 schema, committed migrations, Neon runtime and migration roles | Production readiness returned HTTP 200; migration 0011 journaled |
| CI and secret scanning | GitHub Actions validation and Secret Scan workflows | CI #63 and Secret Scan #130 passed on documentation baseline commit `9c5d908`; follow-up metadata changes trigger a fresh run |

## Product feature matrix

| Feature | State | Notes |
| --- | --- | --- |
| Sign-in and sign-up | Implemented; locally verified | Clerk UI; hosted Vercel demo is configured with matching Development keys; signed-in hosted E2E is still pending |
| Session lifecycle | Clerk-managed | Local verification passed; hosted Vercel restore/logout journey remains unverified |
| Nexus profile | Implemented; locally verified | Verified-email identity mapping; profile update is self-scoped; hosted persistence check remains pending |
| Direct and group chat | Implemented; integration verified | Persistent messages, member authorization and cursor history |
| Presence and typing | Implemented; integration verified | Process-local state; not a multi-instance coordination guarantee |
| Delivery/read receipts | Implemented; integration verified | Persisted per recipient |
| Social account connection | Verified (mock) | Deterministic demo identities; no live OAuth |
| Social metrics and analytics | Verified (mock) | Fixture snapshots and charts; no live provider API calls |
| Post drafts | Implemented; integration verified | Text CRUD, target validation, optional external image URL and ownership checks |
| Content planner | Implemented; integration verified | Calendar, timezone-aware planned dates and draft/planned state |
| Scheduled publishing | Implemented (mock) | Persistent job/attempt records, locking, retries and manual retry; no real provider publish |
| Worker endpoint | Production smoke verified | Authenticated run #23 returned `processed: 0`; a separate controlled mock due-job execution persisted one successful attempt |
| Account recovery email | Clerk-managed | Verify through the active Clerk instance; no Nexus Resend sender is needed for Clerk auth flows |
| Admin management | Not implemented | Admin role is reserved; there is no public admin console |
| Binary media uploads | Excluded | Only optional external HTTP(S) image URL references are stored |
| Message edit/delete | Excluded | Not part of current release |
| End-to-end encryption | Not implemented | Do not claim E2EE |
| Live social OAuth/publishing | Deferred | Requires selected provider, approved app/access and separate integration work |

## Verification summary

| Phase | State | Evidence |
| --- | --- | --- |
| 0 — Foundation | Complete | 20/20 clean-checkout checks |
| 1 — Requirements/design | In progress | 153/153 design checks passed; external project-head/department approvals and official report inputs remain pending |
| 2 — Environment/database/API | Complete | 20 verification gates and 19 API/database tests |
| 3 — Initial auth/user management | Complete for original implementation | 20 gates and 30 tests; later replaced by Clerk |
| 4 — Frontend shell | Complete | 28 checks and workspace build verification |
| 5 — Chat foundation | Complete | 13 gates and 31 API/database tests |
| 6 — Collaboration/security | Complete | 13 gates and 31 API/database tests |
| 7 — Mock social-provider foundation | Complete | 13 gates and 34 API/provider tests |
| 8 — Mock analytics | Complete | 23 gates and 34 API/provider tests |
| 9 — Content/calendar | Complete | 19 gates and content integration checks |
| 10 — Scheduling/mock publishing | Complete | 22 gates and 40 API/database/provider/security tests in the final recorded suite |
| 11 — Integration consolidation | Complete | 8/8 browser E2E tests across Chromium and Firefox |
| 12 — Quality hardening | Complete for defined local scope | 18/18 browser tests, 40 API tests, 400-request isolated load smoke, axe, dependency audit and Gitleaks evidence |
| 13 — Deployment/handover | In progress | Vercel web/API and Neon deployed; hosted demo uses matching Clerk Development keys and passes HTTP/DB smoke; signed-in browser E2E and handover remain |

## Production data and operations

The last read-only Production aggregate query found:

| Metric | Count |
| --- | ---: |
| Nexus users | 6 |
| Clerk-linked Nexus users | 0 |
| Users awaiting Clerk linking | 6 |
| Existing password hashes preserved | 6 |
| Legacy sessions | 12 |
| Password-reset-token rows | 0 |

No Production data was modified during verification. Synthetic test identities remain and must not be deleted without explicit owner approval.

The project owner waived a separately managed backup/restore workflow. This is an accepted operational risk; do not claim an independent retained backup. The initial rate limiter and presence/typing state are process-local and require shared coordination before multi-replica use.

## Remaining release work

1. Run a signed-in browser journey against the hosted Vercel demo using the Clerk Development instance: sign-in, verified-email identity mapping, profile update/reload, session restoration/logout and Socket.IO/chat.
2. Capture the sanitized browser/network evidence and update the E-050 status after that run.
3. Keep the current hosted app labelled as a demo/test environment. Do not use Clerk Development for real production users.
4. For a future Clerk Production release, obtain a domain controlled by the project owner, configure the Clerk DNS records, use matching `pk_live_` / `sk_live_` keys and repeat the authenticated browser checks.
5. Obtain the official department report template, formatting rules and deadline; complete the academic report and external approvals without inventing missing information.
