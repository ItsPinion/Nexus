# Nexus — Branch and main reconciliation record

**Date:** 19 December 2026  
**Repository:** `ItsPinion/Nexus`  
**Target branch:** `main`  
**Scope:** Reconcile every remote branch, closed/open PR, and the content that was carried forward from the historical feature/documentation branches.

## 1. Remote branch inventory

GitHub returned four branches:

| Branch | Purpose | Treatment |
| --- | --- | --- |
| `main` | Current integrated branch | Kept as the release source |
| `feat/clerk-auth-migration` | Clerk auth implementation | PR #1 is merged; source files checked against `main` are identical |
| `docs/phase-1-technical-review` | Requirements, design baseline and validator | PR #2 is merged; Phase 1 design/CI files checked against `main` are identical |
| `phase-13-production-readiness` | Deployment, Neon and handover documentation | PR #3 is merged; its older documentation snapshots were reconciled into the newer `main` documents rather than copied wholesale |

There are no additional remote branches returned by the GitHub branch inventory.

## 2. Pull-request state

| PR | Title | State | Merge commit |
| --- | --- | --- | --- |
| #1 | feat(auth): migrate Nexus authentication to Clerk | Merged | `b445becad81ebd44146e1526ebc773cafdc725e7` |
| #2 | docs: reconcile Phase 1 requirements and approval baseline | Merged | `5394fdab34755ea358eeda00c47ddff363489606` |
| #3 | docs: harden Phase 13 production handover | Merged | `f05c51e1d80c03ceff51339193ee0037bc05d4bf` |

The repository has zero open pull requests.

## 3. Why GitHub compare showed branches as “ahead”

The old branch refs are diverged from the current `main` ref. A compare result reports commits on each side of a common ancestor; that is a commit-graph measurement, not a reliable count of changes absent from `main`. The three feature branches had already been integrated through their merged PRs, and `main` has continued to receive later commits.

The compare results at this review were:

| Branch | Commits reported ahead of main | Commits main is ahead |
| --- | ---: | ---: |
| `docs/phase-1-technical-review` | 22 | 33 |
| `feat/clerk-auth-migration` | 10 | 32 |
| `phase-13-production-readiness` | 19 | 31 |

These counts do not mean the PR changes are missing. The content checks below compare actual file blobs on each branch.

## 4. Phase 1 branch content verified on main

The following paths were fetched from both `main` and `docs/phase-1-technical-review`. Each pair returned the same blob SHA:

- `docs/phase-1/README.md`
- `docs/phase-1/data-model.md`
- `docs/phase-1/roles-permissions.md`
- `docs/phase-1/acceptance-criteria.md`
- `docs/phase-1/open-decisions.md`
- `docs/phase-1/proposed-scope.md`
- `docs/phase-1/socket-contract.md`
- `docs/evidence/phase-1-ci-validation-2026-12-18.md`
- `.github/workflows/ci.yml`
- `scripts/test-phase-1.sh`

The branch's older `docs/plan.md` and `docs/test-log.md` snapshots are superseded by newer versions on `main`; they do not contain later hosted deployment or Clerk verification updates.

## 5. Clerk branch source content verified on main

The following paths were fetched from both `main` and `feat/clerk-auth-migration`. Each pair returned the same blob SHA:

- API identity/auth: `apps/api/src/auth/middleware.ts`, `apps/api/src/auth/service.ts`, `apps/api/src/auth.test.ts`
- API/realtime/publishing: `apps/api/src/chat/socket.ts`, `apps/api/src/publishing/routes.ts`, `apps/api/src/social/routes.ts`, `apps/api/src/server.ts`
- Database migration/schema: `packages/db/drizzle/0011_clerk_auth.sql`, `packages/db/src/schema/index.ts`
- Web auth and app bootstrap: `apps/web/src/auth/AuthContext.tsx`, `apps/web/src/pages/AuthPage.tsx`, `apps/web/src/main.tsx`, `apps/web/src/App.tsx`, `apps/web/src/api/client.ts`, `apps/web/src/layout/AppShell.tsx`
- Browser test setup/journeys: `playwright.config.ts`, `e2e/helpers.ts`, `e2e/auth.spec.ts`, `e2e/chat.spec.ts`, `e2e/security.spec.ts`

Migration 0011 on `main` contains both the nullable unique `clerk_user_id` column and the required `password_hash DROP NOT NULL` statement. Existing password hashes, user rows and legacy auth tables remain preserved.

These checks cover the central application, migration and E2E paths changed by PR #1. The PR itself is merged; no second feature merge is required.

## 6. Phase 13 documentation reconciliation

The Phase 13 branch contains dated versions of the deployment architecture, operations runbook, Neon setup and Production smoke report. Their older text also includes obsolete configuration assumptions and rollout stages, including:

- An earlier pre-Clerk deployment and migration state.
- Historical Vercel deployment IDs and commits that are no longer current.
- Old instructions for Resend-based password reset, despite Clerk now owning authentication email.
- Old statements that Clerk migration 0011 was still pending or destructive.
- Previous Production/Preview key arrangements that no longer describe the hosted demo.

Those files were not copied over the current `main` documents because that would roll back the project record. The still-valid implementation detail has been retained in the updated `main` documents:

- `docs/phase-13/deployment-architecture.md` now records the source-controlled Vercel web/API rewrites, separate Socket.IO function, pooled/direct/migration roles, connection-pool limits, scheduled worker boundary and the dated Neon restore test.
- `docs/phase-13/operations-runbook.md` now records the HTTP/API versus Socket.IO routing, CORS evidence, current Clerk Development demo configuration, historical recovery test and the accepted backup risk.
- `docs/phase-13/neon-setup.md` now records the provisioned Neon project/roles, Drizzle migration boundary and the historical isolated restore result.
- `docs/evidence/phase-13-production-smoke-2026-12-18.md` already carries the historical smoke audit and cutover addenda; the later E-049/E-050 records describe the Clerk mismatch and hosted demo correction.

The 11 December 2026 Neon snapshot/restore smoke was retained as historical evidence: a snapshot of Production `main` was restored to an isolated temporary branch; the restored branch reached `ready` with `restore_status: restored` and its twelve application tables plus the Drizzle journal matched. The temporary snapshot and branch expired on 12 December 2026. This is not a currently retained backup or a durable disaster-recovery guarantee.

## 7. Final disposition

- All three existing PRs are merged.
- The central source-code and migration files from the Clerk branch are present on `main` with identical file blob hashes.
- The Phase 1 design, validator and CI files checked above are present on `main` with identical file blob hashes.
- The historical Phase 13 branch is not merged wholesale because its content is older than the current deployment state; relevant technical detail has been incorporated into the current `main` documents.
- No force-push was performed and no historical branch was deleted.
- Later hosted-demo documentation updates are committed directly to `main`. A fresh CI/Secret Scan run is required for the final reconciliation commit.

This record distinguishes merged content from archived branch history. It does not claim that the old branch refs themselves were deleted or rewritten.
