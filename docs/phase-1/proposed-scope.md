# Proposed Scope and Priorities

**Status:** Draft — pending user/internship stakeholder approval.  
**Project:** Nexus

## Product summary

Nexus is a web workspace with two planned areas:

1. **Social media workspace:** connect supported social accounts, review account metrics, prepare drafts, and schedule/publish supported content.
2. **Realtime collaboration:** direct and group conversations with persistent messaging, delivery/read state, presence, and unread notifications.

The web client, HTTP API, realtime server, and database share a modular-monolith architecture.

## Proposed release priorities

The following prioritization is a recommendation for discussion, not an approved commitment.

| Priority | Capability                | Included behavior                                                   | Dependency / boundary                                    |
| -------- | ------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------- |
| P0       | Identity and profile      | Register, sign in/out, session lifecycle, own profile               | Authentication/security design                           |
| P0       | Application shell         | Navigation, protected areas, loading/error/empty states             | Depends on identity                                      |
| P0       | Direct chat               | Create/find direct conversation, persist/send/history               | Authenticated conversation membership                    |
| P0       | Group chat                | Create group, manage membership, send/history                       | Group permissions and membership rules                   |
| P0       | Realtime collaboration    | Socket authentication, message events, presence, typing, read state | Event contract and persistence                           |
| P1       | Social account foundation | Provider adapter and mock connect/disconnect                        | Start with mock data; provider approval not assumed      |
| P1       | Analytics                 | Normalized metric snapshots, summary cards, trends                  | Deterministic fixtures first                             |
| P1       | Content planning          | Draft CRUD, target selection and calendar                           | Media policy pending                                     |
| P1       | Scheduling                | Persist schedule, worker state, retry/cancel, mock publishing       | PostgreSQL-backed job strategy                           |
| P2       | Live social integrations  | Real OAuth, metrics and supported publish operations                | Provider approval, scopes, account eligibility, quotas   |
| P2       | Advanced chat security    | E2EE, if required                                                   | Separate threat model, protocol and key lifecycle design |

**Proposed MVP:** Deliver the application shell, authentication, persistent direct/group chat and core collaboration first. Develop social workflows against mock providers until platform access and the MVP's final boundaries are approved.

## Explicit constraints

- Hono is the HTTP framework; do not replace it with Express.
- PostgreSQL is the single application database.
- Drizzle ORM manages database schema and migrations.
- Socket.IO provides realtime transport.
- No dedicated media/object-storage service is to be introduced.
- The application starts as a pnpm monorepo modular monolith.
- Mock social providers are acceptable for repeatable development; mock results must be labelled as mock data.
- No end-to-end encryption claim is permitted unless a reviewed protocol and implementation actually provide it.

## Media policy options

**Decision pending.** The confirmed constraint is that the system will have no dedicated media storage service. That does not by itself determine whether a post may contain an externally hosted media URL.

Options to approve:

- **Option A:** Text-only drafts/posts for the first release.
- **Option B:** Text plus externally hosted URLs; Nexus stores only the URL and metadata, not the media binary.

No media upload, media proxy, or object-storage feature is included in either option.

## Candidate social platforms

X and Instagram are mentioned as possible integration targets in the initial project notes, but neither live integration is approved or verified in this design baseline. Confirm the actual target platforms, eligible account types, permissions and the exact operations required. Mock adapters should be used until access is confirmed.

## Out of scope unless explicitly approved

- Dedicated image/video storage or upload infrastructure.
- A separate MongoDB database.
- Microservices or independently deployed backend services.
- Custom cryptographic algorithms.
- Unapproved live social publishing.
- Claims of production readiness, security audit, performance guarantees or third-party approval without evidence.

## Approval record

| Item                         | Current status     | Required action                             |
| ---------------------------- | ------------------ | ------------------------------------------- |
| Proposed P0/P1/P2 priorities | Pending approval   | Review MVP order and feature boundary       |
| Media option A or B          | Pending decision   | Select text-only or external URL support    |
| Target social platforms      | Pending decision   | Confirm platform/account/API operations     |
| Encryption guarantee         | Pending decision   | Specify TLS, at-rest encryption and/or E2EE |
| Final project title          | Provisional: Nexus | Confirm wording for official forms          |
