# Open Decisions and Required Inputs

**Review updated:** 18 December 2026  
**Purpose:** Separate verified project facts, proposed release defaults, deferred scope and inputs that only the project head/department can approve. No external approval is implied by this register.

| ID | Decision / input | Current position | Required next action |
|---|---|---|---|
| D-01 | Project/report title | Working title: **Nexus: Design and Development of a Unified Social Media Management and Real-Time Team Collaboration Web Application**. | Confirm whether the department requires prescribed wording. |
| D-02 | Internship organization and role | Developer-supplied record: Codec Technologies — Web Developer Intern; Pan India, Hybrid. | Verify spelling and role against the official internship record before report submission. |
| D-03 | Supervisor/contact and dates | Developer-supplied record: Dr. Anurag Shrivastava as contact; reporting to assigned Project Head(s); 01 July 2026–01 September 2026. | Verify exact designation, reporting label and dates against official records. |
| D-04 | Department report template and format | **Pending external input.** No official template or formatting guide is recorded in the repository. | Obtain the department's template, mandatory chapters, page/format rules, certificate/declaration requirements and citation style. |
| D-05 | Submission deadline and approvals | **Pending external input.** No confirmed deadline or sign-off route is recorded. | Confirm deadline, required signatures and who approves the project scope/report. |
| D-06 | MVP priorities and release scope | Working baseline is implemented: authenticated workspace/chat first; social accounts, analytics and publishing use deterministic mock-provider behavior. Live provider APIs are deferred for this release. | Obtain project-head/department sign-off on the bounded release scope. |
| D-07 | User roles and group governance | Provisional implementation baseline: regular users own their records; no admin UI or global admin access is exposed; direct chats are unique per user pair; group owner manages membership and transfers ownership before leaving; members may leave. | Confirm whether an admin UI/operations or moderator role is required. Otherwise approve the current user/owner-only model. |
| D-08 | Post/message media format | Implemented release boundary: text content with an optional validated external HTTP(S) image URL. No binary upload, media proxy or dedicated media storage. | Confirm this limitation is acceptable for the internship release; do not expand scope without a recorded change. |
| D-09 | Target social platforms | No live platform is selected. The current release uses mock accounts, metrics and publishing; live integrations are deferred. | No provider selection is required for this release. Reopen only if a future scope change selects a platform. |
| D-10 | Live API access | No live OAuth credentials, platform scopes or authorized provider test account are part of the current release. | Treat as deferred, not as a Phase 1 blocker. Verify provider-specific access before any future live integration. |
| D-11 | Chat encryption guarantee and stored-data encryption | Production frontend/API use Vercel HTTPS endpoints and the application database is on Neon. Vercel documents HTTPS for deployments; Neon documents required SSL/TLS connections and AES-256 encryption for data at rest. This is provider-managed encryption, not application-layer E2EE. | Retain the bounded claim in the report; verify current production URLs/configuration and do not claim E2EE, a penetration test or a security certification. |
| D-12 | Data deletion and retention | **Proposed MVP policy, not approved:** no account-deletion workflow or automatic chat-history purge in this release; messages remain available while the account/conversation data exists; leaving a group does not erase prior messages; logout/expiry revokes or invalidates sessions; owners can delete their own drafts. No legal/compliance retention period is claimed. | Project head/department must approve the retention boundary and any account-deletion/anonymization expectations before the policy is treated as final or real-user retention is expanded. |
| D-13 | Direct-chat uniqueness and group governance | Provisional ADR-017 behavior is implemented and tested: one direct conversation per normalized participant pair; creator is group owner; owner-only membership management; owner transfers ownership before leaving; members may leave. | Review and approve these rules during formal scope sign-off; change only through an explicit decision. |
| D-14 | API envelope, pagination and send transport | Provisional implemented contract: `{data,meta}` response envelope; message history cursor with 50-item default and 100-item maximum; Socket.IO sends messages while REST manages conversations/history. | Review the existing API/socket contract during formal sign-off. |
| D-15 | Presence and receipt semantics | Provisional implemented contract: online while at least one authenticated socket exists; delivered means recipient-client acknowledgement; read advances through a message cursor; unread is derived from unread receipt rows. Presence/typing coordination remains process-local. | Review these user-visible meanings and the documented single-process limitation during formal sign-off. |
| D-16 | Performance and reliability targets | Existing Phase 12 local smoke baseline: 400 health/readiness requests at concurrency 10, zero failures, and p95 below 1,000 ms per endpoint. The recorded run was well below the threshold. This is a bounded regression smoke test, not a user-facing latency SLO or production capacity benchmark. | Accept or replace this limited smoke gate; do not claim production throughput/availability targets without a representative workload and measurement. |
| D-17 | Supported browsers and runtime | Tested compatibility baseline: Node.js 22 or newer; Chromium and Firefox; responsive checks at 360, 390, 768, 1024 and 1440 CSS-pixel widths. Safari/WebKit is not in the verified matrix. | Confirm this is sufficient for submission, or add a browser target and its test evidence. |

## Decision status vocabulary

- **Verified project fact:** supported by code, test evidence or current deployment records.
- **Proposed / provisional:** a working default that still needs project-head/department approval where stated.
- **Deferred:** intentionally outside the current release; not a blocker unless scope changes.
- **Pending external input:** only the department, supervisor or project head can supply or approve it.

## Rules

- Do not invent organization details, formal designations, department rules or approvals.
- Do not describe mock providers as live integrations.
- Do not claim live social publishing until an authorized provider account has passed an integration test.
- Do not claim E2EE based on HTTPS/TLS or database encryption.
- External image URLs are references only. Do not introduce uploads, proxying or dedicated storage without a recorded scope change.
- A proposed retention rule is not an approved legal/compliance policy; record the approving authority and date before treating it as final.
