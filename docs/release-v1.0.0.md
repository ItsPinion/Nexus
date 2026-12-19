# Nexus v1.0.0

**Release date:** 20 December 2026  
**Release channel:** MVP / hosted demo  
**Primary branch:** main  
**Release tag:** v1.0.0

## Release statement

Nexus v1.0.0 is the first consolidated release of the agreed MVP/demo scope. The application source, package metadata, operating instructions, verification evidence and feature boundaries are documented together. There are no remaining blockers within this declared release scope.

This is deliberately a scoped MVP/demo release, not a claim that every possible production-hardening or third-party integration task is complete. The hosted Vercel environment uses Clerk Development credentials. The release must not be presented as a Clerk Production authentication service or used to onboard real production users.

## What is included

- **Application:** React, TypeScript, Vite, Tailwind CSS, Hono, Node.js and pnpm workspaces.
- **Data:** PostgreSQL 17, Drizzle ORM, committed migrations and Neon-hosted persistence.
- **Identity:** Clerk-backed sign-in/session integration with Nexus-owned UUID user records, profile fields and roles.
- **Messaging:** Direct and group conversations, membership authorization, persisted messages, presence/typing events and delivery/read receipts.
- **Content:** Draft management, planner/calendar, scheduled jobs, retry handling and a publishing worker endpoint.
- **Social layer:** Mock social-account connections, fixture analytics and mock publishing.
- **Delivery:** Vercel web and API projects, web-origin HTTP proxy, direct Socket.IO API path and GitHub Actions validation/secret scanning.

## Deployment

| Component | Hosted address                                                   | Release state                     |
| --------- | ---------------------------------------------------------------- | --------------------------------- |
| Web       | [nexus-web-green.vercel.app](https://nexus-web-green.vercel.app) | Vercel deployment READY           |
| API       | [nexus-api-vert.vercel.app](https://nexus-api-vert.vercel.app)   | Vercel deployment READY           |
| Database  | Neon PostgreSQL 17                                               | API readiness reports database ok |

The web and API production deployments were verified on the same consolidated main source baseline. The v1.0.0 release commit/tag includes documentation and version metadata and is promoted through the existing main deployment workflow.

## Verification record

| Check                             | Result                 | Notes                                                                                        |
| --------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------- |
| Phase 1 design-artifact validator | 153/153 passed         | Validates documentation consistency and coverage, not external stakeholder approval.         |
| Phase 2 isolated DB test gate     | 20/20 passed           | Fresh disposable PostgreSQL; migration isolation verified.                                   |
| API/database integration          | 43/43 passed           | Isolated PostgreSQL 17; deterministic test auth.                                             |
| Clerk Chromium local E2E          | 10/10 passed           | Local Clerk test instance.                                                                   |
| GitHub CI                         | Passed                 | Workspace type-check/build, migrations and API/database tests on consolidated main baseline. |
| GitHub Secret Scan                | Passed                 | Repository-history and working-tree scan on consolidated main baseline.                      |
| Vercel deployments                | Both READY             | Web and API from the same main source commit.                                                |
| Hosted web/API smoke              | HTTP 200               | Web root, API liveness and Neon-backed readiness.                                            |
| Socket.IO auth boundary           | Invalid token rejected | Confirms the unauthenticated boundary, not a real authenticated chat session.                |

The release evidence is recorded in [the test log](test-log.md), [the evidence register](evidence/README.md), and the dated [hosted demo verification](evidence/phase-13-hosted-demo-check-2026-12-19.md).

## Known limitations and accepted boundaries

These are explicit v1.0.0 scope decisions, not unreported completed work:

1. **Clerk environment:** Vercel uses a matching Clerk Development key pair. A Clerk Production domain/cutover is not part of this release. The hosted signed-in browser flow has not been independently accepted end-to-end.
2. **Social providers:** Connections, metrics and publishing use deterministic mock data/behavior. Live OAuth, live provider metrics and real publishing are excluded.
3. **Horizontal scale:** Presence, typing and initial rate-limit state are process-local. Multi-instance shared coordination is not claimed.
4. **Recovery:** The project owner did not select a separately managed retained backup/restore service. An independently retained recovery copy is not claimed.
5. **Feature scope:** No public admin console, binary media hosting, message edit/delete or end-to-end encryption.
6. **License:** No repository license file has been published; reuse and redistribution permissions have not been declared.
7. **Academic handover:** Department-specific internship report formatting, deadlines and external approvals remain separate academic deliverables.

## Repository release contents

- [README](../README.md) — overview, setup and developer commands.
- [Changelog](../CHANGELOG.md) — release history.
- [Feature status](feature-status.md) — implemented capabilities and limits.
- [Development plan](plan.md) — phase history and v1.0.0 closure.
- [Operations runbook](phase-13/operations-runbook.md) — deploy, smoke-check and operational boundaries.
- [Current deployment status](phase-13/current-production-status-2026-12-19.md) — dated hosting/authentication investigation and v1.0.0 disposition.
- [Evidence register](evidence/README.md) — test, deployment and release evidence.
- [Test log](test-log.md) — commands, environments and results.

## Versioning

The root package and all workspace packages are versioned 1.0.0. The Git tag v1.0.0 pins the release source. Future releases should update the package metadata, changelog, release record, evidence register and Git tag together.
