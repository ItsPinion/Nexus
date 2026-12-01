# Requirements Specification — Nexus

**Status:** Draft requirements baseline. Per-requirement draft acceptance criteria are documented in [Phase 1 acceptance criteria](phase-1/acceptance-criteria.md). The criteria define future feature tests; they do not mean those features are implemented.

## 1. Functional requirements

| ID    | Requirement                                                                             | Status                                |
| ----- | --------------------------------------------------------------------------------------- | ------------------------------------- |
| FR-01 | A user can register, sign in, sign out, and maintain an authenticated session.          | Planned                               |
| FR-02 | A user can view and update a profile.                                                   | Planned                               |
| FR-03 | A user can connect and disconnect supported social accounts.                            | Planned; provider access pending      |
| FR-04 | The application can retrieve or ingest metrics for connected accounts.                  | Planned                               |
| FR-05 | The dashboard can display metric summaries and historical charts.                       | Planned                               |
| FR-06 | A user can create, edit, and save text post drafts with an optional external image URL. | Planned                               |
| FR-07 | A user can schedule content for supported platforms.                                    | Planned; provider constraints pending |
| FR-08 | A user can publish content where the provider API permits it.                           | Planned; provider constraints pending |
| FR-09 | Users can start and participate in one-to-one conversations.                            | Planned                               |
| FR-10 | Users can create and participate in group conversations.                                | Planned                               |
| FR-11 | Messages are persisted and delivered to connected clients in real time.                 | Planned                               |
| FR-12 | The chat interface can show message delivery/read state.                                | Planned                               |
| FR-13 | The chat interface can show online/offline presence.                                    | Planned                               |
| FR-14 | The application can show relevant notifications and unread counts.                      | Planned                               |

## 2. Non-functional requirements

| ID     | Quality attribute | Requirement                                                                                                                                               |
| ------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-01 | Security          | Password hashing, authenticated and authorized access, safe secret handling, input validation, TLS in transit, and deployment-managed encryption at rest. |
| NFR-02 | Privacy           | Social tokens and personal conversation data must not be exposed in logs or client-visible responses.                                                     |
| NFR-03 | Reliability       | Persisted messages and scheduled-post state must survive application restarts.                                                                            |
| NFR-04 | Consistency       | Message ordering, membership checks, and read-state updates must be handled deliberately.                                                                 |
| NFR-05 | Maintainability   | Use feature-oriented modules, shared types/schemas, and documented database migrations.                                                                   |
| NFR-06 | Usability         | Provide clear loading, empty, success, and error states; support common desktop and mobile viewports.                                                     |
| NFR-07 | Compatibility     | Define and test supported browsers and runtime versions before release.                                                                                   |
| NFR-08 | Observability     | Log relevant server events without logging credentials, access tokens, or message contents unnecessarily.                                                 |

## 3. Security and encryption baseline

The recommended first-release baseline is TLS for network transport and deployment-managed encryption at rest for the production database/storage environment. These controls protect different layers and neither provides end-to-end encryption (E2EE). E2EE is excluded from the MVP. It may be reconsidered only after a threat model, identity/key verification design, key lifecycle, and reviewed protocol/library are approved. Do not claim E2EE based on HTTPS/TLS or database encryption. Password hashing and secret handling remain mandatory, separate controls.

## 4. Content and media URL constraint

The first release supports text posts and chat messages with optional external image URLs. URLs must be HTTP(S); Nexus stores the URL only. Image files are not uploaded, proxied, transformed or stored. Do not add dedicated media/object storage without a separate scope/security review.

## 5. Acceptance criteria

Acceptance criteria for FR-01 through FR-14 and NFR-01 through NFR-08 have been drafted in [Phase 1 acceptance criteria](phase-1/acceptance-criteria.md). The Phase 1 validator checks that each declared requirement has a design-level scenario. A requirement is not implemented or passed merely because its acceptance scenario exists; runtime tests must be added when the corresponding feature is built.
