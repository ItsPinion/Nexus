# Requirements Specification — Nexus

**Status:** Draft requirements baseline. Per-requirement draft acceptance criteria are documented in [Phase 1 acceptance criteria](phase-1/acceptance-criteria.md). The criteria define future feature tests; they do not mean those features are implemented.

## 1. Functional requirements

| ID    | Requirement                                                                    | Status                                |
| ----- | ------------------------------------------------------------------------------ | ------------------------------------- |
| FR-01 | A user can register, sign in, sign out, and maintain an authenticated session. | Planned                               |
| FR-02 | A user can view and update a profile.                                          | Planned                               |
| FR-03 | A user can connect and disconnect supported social accounts.                   | Planned; provider access pending      |
| FR-04 | The application can retrieve or ingest metrics for connected accounts.         | Planned                               |
| FR-05 | The dashboard can display metric summaries and historical charts.              | Planned                               |
| FR-06 | A user can create, edit, and save post drafts.                                 | Planned                               |
| FR-07 | A user can schedule content for supported platforms.                           | Planned; provider constraints pending |
| FR-08 | A user can publish content where the provider API permits it.                  | Planned; provider constraints pending |
| FR-09 | Users can start and participate in one-to-one conversations.                   | Planned                               |
| FR-10 | Users can create and participate in group conversations.                       | Planned                               |
| FR-11 | Messages are persisted and delivered to connected clients in real time.        | Planned                               |
| FR-12 | The chat interface can show message delivery/read state.                       | Planned                               |
| FR-13 | The chat interface can show online/offline presence.                           | Planned                               |
| FR-14 | The application can show relevant notifications and unread counts.             | Planned                               |

## 2. Non-functional requirements

| ID     | Quality attribute | Requirement                                                                                                                                   |
| ------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-01 | Security          | Password hashing, authenticated and authorized access, safe secret handling, input validation, and secure transport in deployed environments. |
| NFR-02 | Privacy           | Social tokens and personal conversation data must not be exposed in logs or client-visible responses.                                         |
| NFR-03 | Reliability       | Persisted messages and scheduled-post state must survive application restarts.                                                                |
| NFR-04 | Consistency       | Message ordering, membership checks, and read-state updates must be handled deliberately.                                                     |
| NFR-05 | Maintainability   | Use feature-oriented modules, shared types/schemas, and documented database migrations.                                                       |
| NFR-06 | Usability         | Provide clear loading, empty, success, and error states; support common desktop and mobile viewports.                                         |
| NFR-07 | Compatibility     | Define and test supported browsers and runtime versions before release.                                                                       |
| NFR-08 | Observability     | Log relevant server events without logging credentials, access tokens, or message contents unnecessarily.                                     |

## 3. Security and encryption clarification

The requested chat encryption feature needs a precise definition. TLS protects data in transit; encryption at rest protects stored data under the applicable storage model. Neither by itself provides end-to-end encryption. E2EE would require client-side cryptography, identity/key verification, key lifecycle management, and a reviewed protocol. The final implementation and report must use the exact security properties that are actually delivered.

## 4. Media constraint

Dedicated media storage is excluded. The application must not introduce an S3, Cloudinary, or equivalent object-storage dependency. Whether posts may reference externally hosted media URLs, or whether the first version is text-only, remains to be specified.

## 5. Acceptance criteria

Acceptance criteria for FR-01 through FR-14 and NFR-01 through NFR-08 have been drafted in [Phase 1 acceptance criteria](phase-1/acceptance-criteria.md). The Phase 1 validator checks that each declared requirement has a design-level scenario. A requirement is not implemented or passed merely because its acceptance scenario exists; runtime tests must be added when the corresponding feature is built.
