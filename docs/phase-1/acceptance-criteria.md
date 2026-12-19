# Functional and Non-Functional Acceptance Criteria

**Status:** Draft acceptance baseline. These criteria specify how planned requirements will be tested after implementation. None of these criteria imply that the feature is already implemented.

## Functional requirements

### FR-01 — Registration, authentication and session lifecycle

**User-visible behavior:** A person can register using a valid email and password, sign in, remain signed in within the session policy, and sign out.

**Acceptance tests:**

- **AC-FR-01-A:** Submit valid registration details; create exactly one user and return a non-secret success response.
- **AC-FR-01-B:** Register an already-used email; reject the request without creating a second account.
- **AC-FR-01-C:** Sign in with valid credentials; establish the documented session.
- **AC-FR-01-D:** Sign in with an invalid password; return a generic authentication failure without revealing whether the email exists.
- **AC-FR-01-E:** Sign out/revoke the session; subsequent use of that session is rejected.
- **AC-FR-01-F:** Expired or revoked refresh credentials cannot create a new session.

### FR-02 — Profile management

**User-visible behavior:** An authenticated user can view and update their own profile.

**Acceptance tests:**

- **AC-FR-02-A:** Read the current user's profile and receive only fields approved for client exposure.
- **AC-FR-02-B:** Update allowed profile fields; persisted changes appear on the next read.
- **AC-FR-02-C:** Attempt to change protected fields such as role or another user's profile; reject the operation.
- **AC-FR-02-D:** Submit invalid profile data; return field-level validation errors and do not partially apply the update.

### FR-03 — Social account connection

**User-visible behavior:** A user can connect and disconnect an account for a supported provider.

**Acceptance tests:**

- **AC-FR-03-A:** Complete the mock-provider connection flow; associate the account with the requesting user.
- **AC-FR-03-B:** Reject an invalid OAuth state/callback and do not create an account connection.
- **AC-FR-03-C:** Disconnect an owned account; mark the connection disconnected and prevent further provider operations.
- **AC-FR-03-D:** Prevent one user from viewing or disconnecting another user's connected account.
- **AC-FR-03-E:** Never return provider access/refresh tokens in ordinary API responses or logs.

### FR-04 — Social metric ingestion

**User-visible behavior:** The system can retrieve or ingest metrics for a connected account and retain a timestamped snapshot.

**Acceptance tests:**

- **AC-FR-04-A:** Ingest a known mock-provider fixture; persist the expected normalized metrics and source timestamp.
- **AC-FR-04-B:** Reject or quarantine malformed, unsupported or missing metric values without corrupting existing snapshots.
- **AC-FR-04-C:** Repeating the same provider snapshot does not silently double-count a metric.
- **AC-FR-04-D:** Record provider, account, metric period and collection time so a displayed value can be traced to a source snapshot.

### FR-05 — Analytics dashboard

**User-visible behavior:** A user can view metric summaries and historical trends for accounts they are allowed to access.

**Acceptance tests:**

- **AC-FR-05-A:** For a fixed fixture and period, summary totals equal independently calculated expected values.
- **AC-FR-05-B:** Select a date range; the chart includes only snapshots in the selected range and uses the documented timezone.
- **AC-FR-05-C:** Empty data, provider failure and loading conditions render clear states rather than misleading zeroes.
- **AC-FR-05-D:** Mock-provider values are visibly identified as mock data.
- **AC-FR-05-E:** A user cannot view another user's analytics.

### FR-06 — Post drafts

**User-visible behavior:** A user can create, read, update and delete their own drafts.

**Acceptance tests:**

- **AC-FR-06-A:** Create a valid draft; it is persisted with owner and draft status.
- **AC-FR-06-B:** Update a draft; saved changes appear when reloaded.
- **AC-FR-06-C:** Delete a draft; it is no longer presented as an active draft.
- **AC-FR-06-D:** Reject invalid content or unsupported platform options with clear validation feedback.
- **AC-FR-06-E:** Enforce ownership on read, update and delete.
- **AC-FR-06-F:** Allow optional validated HTTP(S) image URLs on posts and messages; never upload or persist media binaries to dedicated storage.
- **AC-FR-06-G:** Reject image, video, file-attachment and externally hosted media-URL fields in draft create/update requests.
- **AC-FR-06-H:** Display and persist accepted post content as text only; do not fetch, proxy, embed or store external media.

### FR-07 — Content scheduling

**User-visible behavior:** A user can schedule an eligible post and inspect, cancel or retry its job according to the documented state machine.

**Acceptance tests:**

- **AC-FR-07-A:** Schedule a valid post for a future timestamp; persist its timezone/UTC interpretation and pending state.
- **AC-FR-07-B:** Reject invalid timestamps and targets that are not eligible for scheduling.
- **AC-FR-07-C:** Cancel a pending job; it is not executed by the worker.
- **AC-FR-07-D:** A due job is claimed and processed once under concurrent worker attempts.
- **AC-FR-07-E:** A retryable failure records the failure and follows the defined backoff policy without creating duplicate publication.
- **AC-FR-07-F:** Repeated worker runs do not publish the same scheduled job more than once.

### FR-08 — Content publishing

**User-visible behavior:** A user can publish only content and formats supported by the connected provider.

**Acceptance tests:**

- **AC-FR-08-A:** A mock provider accepts an eligible fixture and returns a stored successful publishing result.
- **AC-FR-08-B:** Unsupported provider formats are rejected before publishing.
- **AC-FR-08-C:** A provider error is stored as a failed/needs-action result with a safe user-facing message.
- **AC-FR-08-D:** Repeated retries do not create duplicate posts when the provider supports idempotency or reconciliation.
- **AC-FR-08-E:** Live publishing is considered passed only after a successful test against an authorized provider account and documented scope.

### FR-09 — One-to-one conversations

**User-visible behavior:** Authenticated users can start or find a direct conversation and participate only when they are members.

**Acceptance tests:**

- **AC-FR-09-A:** User A starts a direct conversation with User B; both become members.
- **AC-FR-09-B:** Repeating the creation request returns the same direct conversation rather than creating duplicates.
- **AC-FR-09-C:** A non-member cannot read or join the conversation.
- **AC-FR-09-D:** A conversation member can retrieve paginated history in the documented order.

### FR-10 — Group conversations

**User-visible behavior:** An authorized member can create a group and manage participants using the approved membership rules.

**Acceptance tests:**

- **AC-FR-10-A:** Create a group with valid participants; persist the group and memberships.
- **AC-FR-10-B:** Add/remove a participant only when the acting user has the required permission.
- **AC-FR-10-C:** Removed members cannot read new history or send messages after the removal takes effect.
- **AC-FR-10-D:** Reject invalid membership changes and prevent duplicate membership records.
- **AC-FR-10-E:** Group metadata and participant lists are visible only to authorized members.

### FR-11 — Persistent realtime messaging

**User-visible behavior:** Members can send and receive messages in real time, and messages remain available after reconnect.

**Acceptance tests:**

- **AC-FR-11-A:** Send a valid message; persist it before acknowledging successful delivery to the sender.
- **AC-FR-11-B:** Deliver a new message to connected members of that conversation.
- **AC-FR-11-C:** Reconnect and fetch history; previously persisted messages are returned in stable order.
- **AC-FR-11-D:** Retry a send using the same client message identifier; do not persist a duplicate.
- **AC-FR-11-E:** Reject messages from unauthenticated or non-member clients.
- **AC-FR-11-F:** Paginated history does not leak messages from other conversations.

### FR-12 — Delivery and read state

**User-visible behavior:** The chat interface displays the delivery/read state defined by the product.

**Acceptance tests:**

- **AC-FR-12-A:** A persisted message can transition to the defined delivered state for eligible recipients.
- **AC-FR-12-B:** A recipient read action updates only that recipient's read state.
- **AC-FR-12-C:** Repeated receipt events are idempotent.
- **AC-FR-12-D:** A user cannot write receipts on behalf of another user.
- **AC-FR-12-E:** The UI distinguishes sent, delivered and read only if those states are actually recorded.

### FR-13 — Online/offline presence

**User-visible behavior:** Conversation members can see online/offline state subject to the approved privacy policy.

**Acceptance tests:**

- **AC-FR-13-A:** An authenticated connection registers the user as online.
- **AC-FR-13-B:** Disconnect/reconnect updates state without leaving a stale online record.
- **AC-FR-13-C:** Multiple active sessions do not mark a user offline while another valid session remains.
- **AC-FR-13-D:** Presence is visible only to users permitted by the privacy policy.
- **AC-FR-13-E:** Presence is ephemeral unless a separate product requirement explicitly calls for history.

### FR-14 — Notifications and unread counts

**User-visible behavior:** A user can see relevant notifications and unread counts for authorized activity.

**Acceptance tests:**

- **AC-FR-14-A:** A new eligible message creates the expected notification/unread increment for non-sending members.
- **AC-FR-14-B:** Reading the relevant message/conversation updates unread state according to the defined semantics.
- **AC-FR-14-C:** Replaying the same event does not duplicate notification or increment counts twice.
- **AC-FR-14-D:** A user can list and mark their own notifications as read.
- **AC-FR-14-E:** A user cannot read or alter another user's notifications.

## Non-functional acceptance criteria

These are proposed engineering gates. The compatibility matrix and a bounded operational smoke threshold are now recorded from existing verification. They are project verification baselines, not production service-level objectives.

| ID     | Quality attribute | Proposed acceptance criterion                                                                                                                              |
| ------ | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-01 | Security          | Passwords are stored only as an approved password hash; secrets are absent from source control, responses and logs; authorization is enforced server-side. |
| NFR-02 | Privacy           | Conversation content and provider tokens are not logged by default; user-owned records are isolated in API and socket paths.                               |
| NFR-03 | Reliability       | Persisted messages and scheduled-job state survive API/worker restart; retries are idempotent.                                                             |
| NFR-04 | Consistency       | Conversation membership, message ordering and receipt updates have explicit transactional/idempotent semantics.                                            |
| NFR-05 | Maintainability   | Schema changes use reviewed Drizzle migrations; API/event payloads are validated; feature modules have clear boundaries.                                   |
| NFR-06 | Usability         | Main journeys have loading, empty, success and failure states; keyboard labels and responsive views are checked.                                           |
| NFR-07 | Compatibility     | Supported browser list and Node runtime are declared; smoke checks run on each supported target.                                                           |
| NFR-08 | Observability     | Structured logs include event/request identifiers and error context without credentials or message bodies.                                                 |

## Compatibility and operational smoke baseline

- **Runtime:** Node.js 22 or newer, matching the repository requirement.
- **Browser engines tested:** Chromium and Firefox. Safari/WebKit is not claimed as verified.
- **Responsive widths tested:** 360, 390, 768, 1024 and 1440 CSS pixels across the principal authenticated routes.
- **Operational smoke threshold:** 400 liveness/readiness requests at concurrency 10, zero failed requests, and p95 below 1,000 ms for each endpoint in the isolated local test environment. The Phase 12 evidence records the measured results.
- **Interpretation:** This health/readiness smoke test is a regression gate only. It does not define interactive API/chat latency, expected user concurrency, production capacity or an availability SLA. Those require a representative workload and an explicitly approved target.

## Scope and approval note

All AC-FR and NFR criteria are **design/test specifications**. They become executable product tests as the corresponding phases implement each feature. The working MVP priorities, external-image-URL media policy, provider-neutral mock strategy and TLS/at-rest security baseline are recorded as planning defaults. Project-head/department approval, live provider selection, deployment encryption verification and any future E2EE scope remain open; tests must not imply that planned features are already implemented.
