# Proposed Scope and Priorities

**Status:** Recommended working MVP baseline; project-head/department approval remains pending.
**Project:** Nexus
**Report title:** Nexus: Design and Development of a Unified Social Media Management and Real-Time Team Collaboration Web Application

## Product summary

Nexus is a web workspace with two related areas:

1. **Social media workspace:** prepare text drafts with optional external image URLs, review analytics, and model account/content workflows. Initial development uses mock providers and deterministic fixtures; no live platform is committed yet.
2. **Realtime collaboration:** direct and group conversations with persistent messaging, delivery/read state, presence, and unread notifications.

The web client, HTTP API, realtime server, and database share a modular-monolith architecture.

## Recommended MVP priorities

This is the working priority order selected for planning. It is a recommendation, not formal approval by Codec Technologies or the academic department.

| Priority          | Capability                | Included behavior                                                                         | Dependency / boundary                                                                                 |
| ----------------- | ------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| P0                | Identity and profile      | Register, sign in/out, session lifecycle, own profile                                     | Authentication and authorization design                                                               |
| P0                | Application shell         | Navigation, protected areas, loading/error/empty states                                   | Depends on identity                                                                                   |
| P0                | Direct chat               | Create/find direct conversation, persist/send/history                                     | Authenticated conversation membership                                                                 |
| P0                | Group chat                | Create group, manage membership, send/history                                             | Group permissions and membership rules                                                                |
| P0                | Realtime collaboration    | Socket authentication, message events, presence, typing, read state and unread indicators | Persist messages before acknowledging; authorize each event                                           |
| P1                | Social account foundation | Provider abstraction and mock connect/disconnect flows                                    | Synthetic/mock accounts only until a provider is selected                                             |
| P1                | Analytics                 | Metric snapshots, summary cards and trends                                                | Deterministic fixtures; label mock data clearly                                                       |
| P1                | Text content planning     | Text draft CRUD, optional image URL, target selection and calendar                        | No uploads or storage                                                                                 |
| P1                | Scheduling workflow       | Persist schedule, worker state, retry/cancel, mock publishing                             | PostgreSQL-backed job strategy; mock provider only                                                    |
| P2                | Live social integrations  | Real OAuth, metrics and supported publish operations                                      | Deferred until provider selection, account eligibility, API permissions and test access are confirmed |
| Excluded from MVP | End-to-end encryption     | No E2EE feature in the first release                                                      | Reconsider only after a threat model, reviewed protocol and key lifecycle design                      |

**MVP recommendation:** Build a reliable authenticated collaboration product first: application shell, profiles, persistent direct/group chat and core realtime behavior. This gives the project a coherent end-to-end user journey without depending on third-party platform access. Develop the social workspace next against mock accounts and fixtures. Keep live integrations outside the MVP until the exact provider, supported account type and API permissions are verified.

## Explicit constraints

- Hono is the HTTP framework; do not replace it with Express.
- PostgreSQL is the single application database.
- Drizzle ORM manages database schema and migrations.
- Socket.IO provides realtime transport.
- No dedicated media/object-storage service is to be introduced.
- The application starts as a pnpm monorepo modular monolith.
- Mock social providers are acceptable for repeatable development; mock results must be labelled as mock data.
- The first release supports text posts with optional external image URLs. No media uploads, proxy or object storage.
- MVP security baseline: TLS for network transport and deployment-managed encryption at rest for the production database/storage environment. This does not provide E2EE.
- No E2EE claim is permitted unless a reviewed protocol and implementation actually provide it.

## Social platform strategy

No target platform is selected for the MVP. A provider-neutral adapter and mock account fixtures keep the application testable without committing to an API that may require approval, restricted account types or permissions. A live provider should be selected only after the project confirms which account operations are required and developer access is available.

The initial project notes named X and Instagram as candidates, but neither is approved or verified as a live integration. Do not label either as integrated.

## Text-only content policy

The current content model is **text-only, with optional external HTTP(S) image URL references**. Nexus does not accept binary media uploads, host media files, proxy remote media or transform image assets.

## Security terminology

- **TLS in transit:** protects data while it travels between the browser and server.
- **Encryption at rest:** protects stored database/disk data when the production hosting environment provides and enables it.
- **End-to-end encryption (E2EE):** message contents are encrypted on sender devices and decrypted on recipient devices; the server should not be able to read plaintext message contents.

The MVP target is TLS plus deployment-managed at-rest protection. E2EE is excluded from the first release. Password hashing and secret handling remain separate security requirements and must still be implemented.

## Out of scope unless explicitly approved

- Dedicated image/video storage, media uploads or media proxying; optional external image URLs are allowed.
- A separate MongoDB database.
- Microservices or independently deployed backend services.
- Custom cryptographic algorithms.
- Live social OAuth, analytics or publishing before provider access is verified.
- E2EE in the MVP.
- Claims of production readiness, security audit, performance guarantees or third-party approval without evidence.

## Release boundary and implementation reconciliation

The current release has been implemented against the bounded mock-provider scope. Social accounts, analytics and publishing use deterministic mock data/provider behavior; live OAuth, live provider metrics and live social publishing are deferred. Nexus-owned drafts, posts and chat messages remain application data; optional external image URLs are references only.

The current access-control baseline is normal user ownership plus owner-managed groups. The database role enum includes an admin value, but this release does not expose an admin console or global access to private user content. Group moderators are not part of the implemented baseline.

The deployment security baseline is provider-managed HTTPS/TLS and database encryption at rest (Vercel and Neon). This does not encrypt message content end-to-end and does not constitute a security certification.

## Approval record

| Item | Current status | Required action |
|---|---|---|
| Project/report title | Recommended working title recorded | Confirm prescribed department wording |
| Internship details | Developer-supplied details are recorded | Verify formal labels/dates against official internship documents |
| MVP priorities and mock-only provider scope | Implemented as the current bounded release | Obtain project-head/department sign-off |
| Roles and group governance | User/owner-only working baseline documented and implemented | Confirm no admin UI or moderator role is required |
| Media policy | Optional external HTTP(S) image URLs; no uploads or storage | Confirm acceptance of this product limitation |
| Data deletion and retention | Proposed policy documented in D-12; not approved | Obtain project-head/department decision before treating it as final |
| Encryption baseline | Vercel HTTPS/TLS and Neon SSL/TLS plus AES-256 at rest are documented provider controls; no E2EE | Preserve bounded wording; do not claim E2EE or independent certification |
| Compatibility | Node.js 22+, Chromium and Firefox; five responsive widths tested | Confirm compatibility scope for submission |
| Performance evidence | Bounded 400-request health/readiness smoke gate at concurrency 10 | Confirm this is sufficient as a regression gate; no production SLO is claimed |
| Department report format | Not supplied | Obtain official template and formatting rules |
| Submission deadline and sign-offs | Not recorded | Confirm due date and required approvers |
