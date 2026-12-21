# Nexus Project Documentation

This directory is the project record for Nexus and the source material for the internship project report submitted to the department.

## Documentation rules

1. Record implementation only after it exists in the repository.
2. Distinguish **implemented**, **tested**, **planned**, and **pending decision** items.
3. Log substantial changes, commands, test results, issues, and design decisions with dates.
4. Do not invent internship organization details, mentor names, dates, approvals, results, or API access.
5. Capture screenshots and other evidence when a feature or test produces a meaningful result. Add a descriptive entry to the evidence register.
6. Keep credentials, access tokens, private user data, and real secrets out of documentation and screenshots.

## Release documents

- [v1.0.0 release record](release-v1.0.0.md) — release scope, deployment, verification summary, accepted limitations and deferred work.
- [Documentation closeout (21 December 2026)](documentation-closeout-2026-12-21.md) — final documentation index check, current GitHub workflow status, stale-reference reconciliation and declared-scope closure.
- [Changelog](../CHANGELOG.md) — user-visible changes and release history.

## Documents

- [Phase-by-phase development plan](plan.md) — ordered phases, tasks, deliverables, dependencies, exit criteria, and report evidence.
- [Phase 0 verification script](../scripts/test-phase-0.sh) — automated clean-checkout, build, PostgreSQL migration, Hono health, and Socket.IO checks.
- [Phase 1 design baseline](phase-1/README.md) — proposed scope, requirements, acceptance criteria, ER diagram, API/socket contracts, risks and open decisions.
- [Phase 1 design validator](../scripts/test-phase-1.sh) — checks design artifact completeness and FR/NFR coverage; it does not execute runtime product features.
- [Phase 11 security integration audit](phase-11/security-integration-audit.md) — existing security primitives, test discovery fix, integration gaps and provider gating.
- [Phase 11 browser E2E test plan](phase-11/e2e-test-plan.md) — Chromium/Firefox user journeys, isolated test runner and screenshot evidence.
- [Phase 11 live-integration readiness](phase-11/live-integration-readiness.md) — provider onboarding, security groundwork and live-integration decision gates.
- [Phase 12 test matrix](phase-12/test-matrix.md) — cross-browser journeys, responsive matrix, load-smoke workload and current test boundaries.
- [Phase 12 security review](phase-12/security-review.md) — authentication/authorization review, dependency audit findings and residual risks.
- [UI route audit](ui-route-audit.md) — 14 route screenshots, route-by-route visual review, usability findings, conditional Clerk task outcomes and prioritized recommendations.
- [UI route remediation log](route-remediation-log.md) — ordered fixes, source changes, per-step screenshots, verification results and remaining boundaries.
- [Current Phase 13 deployment status](phase-13/current-production-status-2026-12-19.md) — dated deployment topology, Neon state, Clerk environment classification and verification boundaries (historical snapshot; see the documentation closeout for the latest repository status).
- [Phase 13 hosted demo verification](evidence/phase-13-hosted-demo-check-2026-12-19.md) — Development key alignment, Vercel redeployments, live HTTP smoke results and the authenticated-browser verification boundary.
- [Main-branch reconciliation](evidence/main-branch-reconciliation-2026-12-19.md) — Remote branch inventory, merged PR state, blob-level source checks and reconciliation of historical Phase 13 documentation.
- [Phase 13 deployment architecture](phase-13/deployment-architecture.md) — current Vercel, Neon, API proxy, Socket.IO and Clerk environment topology.
- [Phase 13 operations runbook](phase-13/operations-runbook.md) — release, smoke-check, authentication-verification and data-safety procedures.
- [Phase 3 authentication design](phase-3/authentication-design.md) — accepted implementation defaults, API inventory, session lifecycle, security boundaries and deferred account workflows.
- [Phase 3 verification script](../scripts/test-phase-3.sh) — isolated PostgreSQL auth/session/profile and Socket.IO verification.
- [Project charter](project-charter.md) — purpose, scope, objectives, constraints.
- [Requirements](requirements.md) — functional and non-functional requirements.
- [Architecture](architecture.md) — architecture, components, data boundaries and current implementation.
- [Decision log](decision-log.md) — decisions and their rationale.
- [Development log](development-log.md) — dated implementation history.
- [Test log](test-log.md) — commands, test evidence and outstanding verification.
- [Feature status](feature-status.md) — current implemented, verified, planned, pending, and excluded scope.
- [Evidence register](evidence/README.md) — screenshots, diagrams, test outputs and demonstrations.
- [Internship report preparation](internship-report-preparation.md) — report chapter plan and information still required.
- [Weekly progress template](templates/weekly-progress.md) — repeatable progress record.

## Status vocabulary

- **Implemented:** code or configuration exists.
- **Verified:** a documented check or test passed.
- **Planned:** intended work that has not been implemented.
- **Pending:** needs a decision, information, access, or verification.
- **Blocked:** cannot proceed because a dependency is unavailable.

Update the development and test logs as work proceeds. This is a living engineering record, not a claim that every planned feature has already been built.

Content model note: Nexus stores post and chat text itself, with an optional external HTTP(S) image URL. It stores the URL reference only; uploads and dedicated media storage remain excluded.

Core product architecture: Nexus-owned posts and messages are persisted within Nexus; optional external image URL references are supported. Live social providers are optional adapter integrations and not required for core posting/chat.
