# Feature and Implementation Status

**Last verified:** 1 December 2026 (Phase 10 scheduling/publishing mock pipeline integration-tested)
**Verified Phase 0 repository commit:** `79fff6e5dadcb7f3672457d3477ba85bf1639b88`
**Interpretation:** Implemented means code exists; verified means a check was run and passed. Planned product features are not complete.

## Project foundation

| Area                     | Current state                                                                                                                               | Verification                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| GitHub repository        | Created and synchronized with local main                                                                                                    | Phase 0 confirmed origin/main equals the tested commit                                |
| pnpm monorepo            | Implemented with web, API, DB, and shared workspaces                                                                                        | Frozen-lockfile installation passed from a clean GitHub clone                         |
| React/Vite app           | Registration/sign-in, protected profile, React Router v7 routes, responsive shell, live chat UI and analytics/planner placeholders          | Phase 5: workspace type-check/build passed; chat component included                   |
| Tailwind CSS integration | Implemented through the Vite plugin; shared UI primitives and responsive shell styles added                                                 | Phase 4 production build and responsive/accessibility invariant checks passed         |
| Hono API                 | Auth/profile plus protected conversation creation/list, group membership and cursor-paginated message history                               | Phase 5 API/database integration suite passed                                         |
| Socket.IO server         | Per-event session validation, authenticated user rooms, message fan-out, multi-socket presence, ephemeral typing, receipt and unread events | Phase 6 independent authenticated client tests passed                                 |
| PostgreSQL configuration | PostgreSQL 17 Compose service uses package-local credentials and loopback-only host binding                                                 | Compose config, isolated container health and production reset guard passed           |
| Drizzle database package | Managed PostgreSQL client plus users, sessions, conversations, active members, text messages and per-recipient receipts schema/migrations   | Phase 6 additive migration and receipt indexes verified on fresh PostgreSQL           |
| Shared validation        | Health schema plus shared API success/error envelope schemas implemented                                                                    | TypeScript checks and API envelope tests passed                                       |
| Project documentation    | Plan, charter, requirements, architecture, decisions, logs, and report preparation docs implemented                                         | Required docs present in clean checkout                                               |
| Phase 0 verification     | Repeatable clean-checkout test script implemented                                                                                           | 20 checks passed, 0 failed                                                            |
| Phase 2 verification     | Environment, Compose, migration, seed/reset safety, API and lifecycle test harness implemented                                              | 20 verification gates and 19 automated tests passed, 0 failed                         |
| Phase 3 verification     | Auth/profile/session lifecycle, Socket.IO auth, migration and workspace verification harness implemented                                    | 20 verification gates and 30 automated tests passed, 0 failed                         |
| Phase 4 verification     | Responsive shell, route guards, shared auth/API client and reusable UI primitives                                                           | 28 checks passed, 0 failed; workspace builds and production-route smoke checks passed |
| Phase 5 verification     | Chat schema, REST authorization, Socket.IO events, pagination, group governance and chat UI                                                 | 13 phase gates and 31 API/database tests passed; workspace builds passed              |
| Phase 6 verification     | Presence, typing, delivered/read receipts, unread state, session and membership authorization, and security notes                           | 13 phase gates and 31 API/database tests passed; workspace builds passed              |

## Product features

| Feature                         | State           | Notes                                                                                                                        |
| ------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Registration and login          | Verified        | Validated account creation, Argon2id password hashing, generic credential failures, and frontend login/register forms        |
| Refresh-token/session lifecycle | Verified        | 15-minute access tokens, seven-day rotating refresh sessions, hashed persistence, replay-family revocation and logout        |
| User profile management         | Verified        | Authenticated /users/me read/update; only displayName is editable and self-scoped                                            |
| Social account connection       | Planned         | OAuth/provider adapter not implemented                                                                                       |
| Social metric ingestion         | Planned         | Mock provider and normalization still needed                                                                                 |
| Analytics charts                | Planned         | Recharts dependency exists; dashboard charts not implemented                                                                 |
| Post drafts                     | Verified        | Text CRUD with optional image URL, target validation, draft/planned state, calendar and ownership checks (Phase 9)           |
| Post publishing                 | Planned         | Mock-provider workflow first; live platform/API access deferred                                                              |
| Post scheduling                 | Verified (mock) | PostgreSQL job queue, worker, locking, idempotency, retries, failure/manual retry, scheduler state and planner UI (Phase 10) |
| One-to-one chat                 | Verified        | One persistent conversation per unique user pair; authenticated REST history and Socket.IO text messages                     |
| Group chat                      | Verified        | Owner-managed membership, ownership transfer, member leave and active-member authorization                                   |
| Message image URLs              | Verified        | Optional validated HTTP(S) image URL persisted with text messages; no file hosting                                           |
| Message delivery/read receipts  | Verified        | Persisted per recipient; delivered means explicit client acknowledgement; read advances through a message cursor             |
| Online presence                 | Verified        | Multiple authenticated sockets per user; scoped to active-conversation peers; single-process in-memory state                 |
| Typing indicators               | Verified        | Authorized ephemeral state; 3.5-second expiry; process-local rate limit                                                      |
| Unread state                    | Verified        | Derived from unread receipt rows; sidebar badge and live count updates                                                       |
| Message encryption              | Design baseline | No application-layer encryption/E2EE; production TLS and at-rest encryption remain unverified (D-11)                         |
| Media/object storage            | Excluded        | External URL references allowed; no uploads or dedicated media storage                                                       |

## Current limitations

The repository now includes verified authentication, a responsive routed application shell, persistent direct/group chat, and an integration-tested collaboration baseline. Social provider integrations and live provider publishing, deployment, browser-driven UI E2E tests and rendered screenshots remain outstanding. Mock scheduling/publishing execution is implemented and integration-tested. Text draft/calendar workflow is implemented and integration-tested. Message edits/deletes, binary uploads/media storage and E2EE are excluded. Optional external image URL references are supported for posts and messages. Presence/typing are process-local and require shared infrastructure for multi-node deployment. Production TLS/at-rest encryption has not been verified (D-11); account deletion and retention remain pending (D-12). Email verification, password reset, email changes and admin management are deferred.

Phase 0 and Phase 2 verify setup/backend foundations; Phase 3 verifies the implemented authentication behavior in an isolated test environment. These suites do not constitute a formal security audit, penetration test, load test, production deployment, or certification of production readiness. The initial rate limiter is in-memory and single-process.

Update this table whenever a feature changes state, and link relevant tests and evidence from the development/test logs.

## Requirements and design baseline

| Area                            | Current state                                                                                                 | Verification                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Proposed MVP priority           | Recommended working order recorded; project-head/department sign-off pending                                  | Included in updated Phase 1 design validator                                |
| FR-01–FR-14 acceptance criteria | Draft acceptance scenarios documented                                                                         | All 14 requirement mappings passed the Phase 1 validator                    |
| NFR-01–NFR-08 criteria          | Draft non-functional gates documented                                                                         | All 8 criteria passed the Phase 1 validator                                 |
| Roles and permissions           | Draft user/admin matrix; detailed policy pending approval                                                     | Role, default-deny, ownership and membership checks passed                  |
| REST API contract               | Working chat routes: conversation list/create, member changes, cursor history and derived unreadCount         | Phase 6 API/database integration tests passed                               |
| Socket.IO event contract        | Authenticated messaging, presence/typing, delivery/read receipts and unread state events                      | Phase 6 independent authenticated socket-client tests passed                |
| ER model                        | Conceptual ERD plus users, sessions, conversations, members, messages and per-recipient receipts              | Additive migrations 0002/0003; analytics/posting entities remain conceptual |
| Risks and open decisions        | Initial 16-item risk register and 17-item decision register; internship details and working defaults recorded | Updated register coverage checks passed                                     |

**Important:** Phase 1 remains in progress pending formal project-head/department approvals and remaining requirements. Phases 3–10 are implemented and runtime-tested under provisional developer working defaults, not external stakeholder approval. Automated mock publishing/scheduling is verified; live provider integrations remain planned.

## Phase 7 — Social provider integration foundation

- **Status:** Complete for deterministic mock integration; live OAuth/provider access is not implemented or claimed.
- **Delivered:** Provider fixture adapter, capability boundary, persistent account connect/disconnect workflow, normalized mock metrics, authenticated routes and account UI.
- **Limitations:** No OAuth callback/state flow, real token storage, live provider SDK/API, real publishing, refresh token lifecycle, or screenshot/browser E2E.

## Phase 8 — Social analytics dashboard

- **Status:** Complete; deterministic mock data only.
- **Delivered:** Combined audience/account KPIs, mean reported engagement rate, content counts, account-level Recharts comparisons, normalized detail display, and fetch-all refresh.
- **Honest data handling:** No trends or date comparisons are inferred from single snapshots.
- **Evidence:** docs/evidence/phase-8-test-results.log.

## Phase 9 — Content management and calendar

- **Status:** Complete and integration-tested; text content with optional external image URLs.
- **Delivered:** Persistent draft CRUD, account targeting, timezone-aware planned dates, draft/planned state, editor/preview, responsive monthly calendar and list.
- **Validation:** Future-only planner dates, IANA timezone validation, active account ownership and per-user post ownership.
- **Evidence:** `docs/evidence/phase-9-test-results.log`.

## Phase 10 — Scheduling and publishing workflow

- **Status:** Complete and integration-tested (mock publisher).
- **Delivered:** Persistent PostgreSQL publishing jobs and attempts, due-job worker, locking, idempotency, state transitions, retry/backoff, terminal failure, manual retry and mock execution.
- **Evidence:** `docs/evidence/phase-10-test-results.log`.
- **Limitations:** Real provider publishing remains deferred to Phase 11 and platform permissions. Browser E2E/screenshots remain outstanding.

## Phase 11 — Nexus-owned content and collaboration consolidation

- **Status:** In progress — Nexus-owned posts/messages with optional external image URLs are implemented; browser-driven E2E and screenshot evidence remain outstanding.
- **Verified:** Content and chat persist in Nexus. URL references are optional; uploads and dedicated media storage are excluded.
- **Live social provider integration:** Deferred and optional; the mock provider remains the only verified adapter.

### Phase 11 — Security groundwork

- Added tested AES-256-GCM secret encryption and OAuth-state digest verification primitives. These are not yet integrated into persistence, configuration, OAuth endpoints or live provider flows.
