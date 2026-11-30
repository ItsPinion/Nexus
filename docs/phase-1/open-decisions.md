# Open Decisions and Required Inputs

This register prevents assumptions from being treated as approved requirements. Update each item only when there is a verifiable decision or source.

| ID   | Decision / input                                | Current position                                            | Why it matters                                                      | Required next action                                      |
| ---- | ----------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------- |
| D-01 | Official internship/project title               | Provisional title: Nexus                                    | Appears on department forms and report cover                        | Confirm exact official wording                            |
| D-02 | Internship organization and role                | Not recorded in project docs                                | Report metadata must be accurate                                    | Use offer letter/official internship record               |
| D-03 | Supervisor/mentor and internship dates          | Not recorded                                                | Needed for certificate/report declaration                           | Confirm from official records                             |
| D-04 | Department report template, chapters and format | Not supplied                                                | Controls structure, formatting and appendices                       | Obtain department guideline/template                      |
| D-05 | Submission deadline and required approvals      | Not recorded                                                | Controls final schedule and signatures                              | Confirm with department/supervisor                        |
| D-06 | Final MVP priority                              | Draft P0/P1/P2 proposal in `proposed-scope.md`              | Controls schedule and feasibility                                   | Review and approve priorities                             |
| D-07 | User roles                                      | Candidate user/admin only                                   | Determines route and data permissions                               | Confirm whether admin UI/operations are needed            |
| D-08 | Post media format                               | Text-only vs external media URLs                            | No storage service is allowed                                       | Select one option; do not add uploads                     |
| D-09 | Target social platforms                         | X/Instagram candidates only; not approved                   | API scopes and capabilities vary                                    | Confirm exact providers, account types and operations     |
| D-10 | Live API access                                 | Not verified                                                | Real integration may be blocked                                     | Confirm developer app/access and test account             |
| D-11 | Chat encryption guarantee                       | Pending                                                     | TLS, at-rest encryption and E2EE differ materially                  | Choose required guarantee and threat model                |
| D-12 | Data deletion/retention                         | Pending                                                     | Affects database FK behavior, privacy and reports                   | Define account, conversation, message and audit retention |
| D-13 | Direct-chat uniqueness and group governance     | Proposed service-level uniqueness; moderator policy pending | Prevents duplicate direct chats and unauthorized membership changes | Confirm direct pair and moderator rules                   |
| D-14 | API envelope, pagination and send transport     | Draft in `api-contract.md`                                  | Shared client/server contract                                       | Review before implementation                              |
| D-15 | Presence/read receipt semantics                 | Draft in `socket-contract.md`                               | Defines what UI status actually guarantees                          | Approve definitions                                       |
| D-16 | Performance/reliability targets                 | Qualitative NFRs drafted; numeric SLOs pending              | Needed for meaningful performance testing                           | Agree targets and test workload                           |
| D-17 | Supported browsers/runtime for submission       | Node >=22 declared; browser set not selected                | Compatibility testing scope                                         | Select browser matrix                                     |

## Decision status vocabulary

- **Approved:** confirmed by the responsible stakeholder and recorded with date/evidence.
- **Provisional:** a documented recommendation, not yet approved.
- **Pending:** required information or a decision is missing.
- **Blocked:** implementation cannot proceed until a dependency is available.

## Rules

- Do not fill internship or department facts from memory or assumptions.
- Do not describe candidate platforms as integrated.
- Do not treat a mock provider as a live API integration.
- Do not claim E2EE based on HTTPS/TLS alone.
- Do not add media storage to solve the media-format question.
