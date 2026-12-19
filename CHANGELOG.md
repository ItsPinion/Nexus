# Changelog

All notable Nexus releases are documented here.

## [1.0.0] — 2026-12-20

First consolidated release of the agreed Nexus MVP/demo scope.

### Included

- React, TypeScript and Vite web workspace with responsive application shell.
- Hono API, PostgreSQL persistence through Drizzle ORM, and Socket.IO realtime transport.
- Clerk-backed sign-in/session integration and Nexus-owned user/profile/role records.
- Direct and group conversations, persistent messages, presence/typing events, and delivery/read receipts.
- Post drafts, content planning, scheduling workflow and retryable publishing jobs.
- Mock social-account connections, fixture analytics and mock publishing.
- Vercel-hosted web and API deployments backed by Neon PostgreSQL.
- Repeatable workspace build/type-check, database/API integration, browser E2E, accessibility, load-smoke and secret-scan tooling.
- Consolidated README, architecture/operations guidance, feature-status matrix, evidence register and v1.0.0 release record.

### Verification

- Phase 1 documentation validator: 153/153 checks passed.
- Phase 2 isolated database/test gate: 20/20 gates passed in the corrected local run.
- Isolated PostgreSQL 17 API integration suite: 43/43 tests passed.
- Local Clerk Chromium browser suite: 10/10 passed.
- GitHub CI and Secret Scan passed on the consolidated main baseline.
- Vercel frontend and API deployments reached READY.
- Live web root and API health/readiness checks returned HTTP 200; Neon readiness reported ok.
- Invalid Socket.IO authentication was rejected with UNAUTHENTICATED.

### Accepted scope boundaries

- The hosted Vercel deployment uses Clerk Development credentials and is for demonstration/testing; it is not a Clerk Production authentication service.
- A complete authenticated hosted-browser journey is not claimed as verified.
- Social-provider OAuth, live metrics and real social publishing are not included; provider behavior is mock-based.
- Presence, typing and initial rate-limiting state are process-local.
- No independently retained, separately managed backup/restore service is claimed.
- Admin console, binary media uploads, message edit/delete and E2EE are outside this release.

See [the v1.0.0 release record](docs/release-v1.0.0.md) for details.
