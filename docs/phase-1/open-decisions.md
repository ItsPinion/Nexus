# Open Decisions and Required Inputs

This register separates information supplied by the developer from recommendations that still need project-head or department approval.

| ID | Decision / input | Current position | Why it matters | Required next action |
| --- | --- | --- | --- | --- |
| D-01 | Project/report title | Proposed: **Nexus: Design and Development of a Unified Social Media Management and Real-Time Team Collaboration Web Application** | Appears on department forms and report cover | Use as working title; confirm any mandatory department wording |
| D-02 | Internship organization and role | Codec Technologies — Web Developer Intern; Pan India, Hybrid | Establishes internship context | Retain the supplied details; verify spelling against the internship record when preparing the final report |
| D-03 | Supervisor/contact and dates | Dr. Anurag Shrivastava named as contact; reporting to assigned Project Head(s); 01 July 2026–01 September 2026 | Needed for report metadata and certificate pages | Use supplied details; verify exact labels/designations against the official record |
| D-04 | Department report template and format | Not supplied; a standard engineering internship report structure is recommended as a fallback | Controls page order, formatting, chapters and appendices | Obtain the department guideline/template; do not invent formatting rules |
| D-05 | Submission deadline and approvals | Not recorded | Controls final schedule and signatures | Confirm with department and project supervisor |
| D-06 | MVP priorities | Recommended working baseline selected: authentication, app shell and persistent direct/group chat first; mock social workflows second; live integrations later | Controls schedule and feasibility | Use for planning; obtain project-head sign-off before treating scope as formally approved |
| D-07 | User roles | User/admin model remains the design baseline; detailed admin operations and group governance need approval | Determines route and data permissions | Confirm whether a separate admin UI/operations are required |
| D-08 | Post media format | **Text-only** for the first release; no attachments, media URLs, uploads or media storage | Keeps MVP bounded and avoids a storage dependency | Enforce in draft validation and UI; revisit only with explicit approval |
| D-09 | Target social platforms | No live platform selected. Use provider-neutral adapters and mock accounts/data initially | Live API capabilities and permissions vary by platform | Select providers only after project need, account eligibility and API access are known |
| D-10 | Live API access | Not confirmed; live OAuth/analytics/publishing are deferred | Real integration may require developer approval, scopes, eligible accounts and quota access | Verify access and test accounts before scheduling live integration work |
| D-11 | Chat encryption guarantee | Recommended MVP baseline: TLS in transit; deployment-managed database/storage encryption at rest; no E2EE in the MVP | These protections have different threat models and implementation costs | Verify deployment at-rest protection; do not claim E2EE unless separately designed, implemented and reviewed |
| D-12 | Data deletion/retention | Pending | Affects database FK behavior, privacy and reporting | Define account, conversation, message and audit retention |
| D-13 | Direct-chat uniqueness and group governance | Proposed service-level uniqueness; moderator policy pending | Prevents duplicate direct chats and unauthorized membership changes | Confirm direct-pair and moderator rules |
| D-14 | API envelope, pagination and send transport | Draft in `api-contract.md` | Shared client/server contract | Review before implementation |
| D-15 | Presence/read receipt semantics | Draft in `socket-contract.md` | Defines what UI status actually guarantees | Approve definitions |
| D-16 | Performance/reliability targets | Qualitative NFRs drafted; numeric SLOs pending | Needed for meaningful performance testing | Agree targets and test workload |
| D-17 | Supported browsers/runtime for submission | Node >=22 declared; browser set not selected | Compatibility testing scope | Select browser matrix |

## Decision status vocabulary

- **Confirmed from developer input:** supplied directly by the developer; verify against official documents before final submission where required.
- **Recommended / provisional:** the working design choice; it is not external stakeholder approval.
- **Pending:** required information or a decision is missing.
- **Blocked:** implementation cannot proceed until a dependency is available.

## Rules

- Do not invent organization details, formal designations, department rules or approvals.
- Do not describe mock providers as live integrations.
- Do not claim live social publishing until an authorized provider account has passed an integration test.
- Do not claim E2EE based on HTTPS/TLS or database encryption.
- Do not introduce media uploads, media URLs or media storage into the text-only MVP without a recorded scope change.
