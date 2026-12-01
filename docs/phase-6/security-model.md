# Phase 6 — Chat Security and Collaboration Model

**Status:** Implemented working baseline; deployment verification and formal Phase 1 sign-off remain outstanding.

**Date:** 1 December 2026

**Related decision:** ADR-018; open decisions D-11, D-12 and D-15.

## Collaboration semantics

### Presence

A user is online while at least one authenticated Socket.IO connection for that user is connected to this API process. Multiple tabs/devices are tracked as a set of socket IDs; disconnecting one socket does not mark the user offline while another remains connected. Presence is visible only to users who share at least one active conversation. On connect, the client receives a presence snapshot; online/offline transitions are broadcast to current conversation peers.

Presence is ephemeral and process-local. It is not a durable last-seen record and is not coordinated across multiple API instances. A multi-node deployment requires a shared presence store and Socket.IO adapter (for example Redis) before this behavior can be described as globally accurate. Abrupt network failures can remain visible until the transport detects disconnect.

### Typing

Typing start/stop is authorized against active conversation membership. The server aggregates multiple typing sockets per user/conversation and broadcasts only to other active members. Typing expires after 3.5 seconds without a refresh and is also cleared when the last socket contributing to that user's typing state disconnects. Typing-start requests are rate-limited per user/process to 30 events per 10 seconds. Typing state is never persisted.

### Delivery and read receipts

Receipts are persisted per message and recipient in `message_receipts`, uniquely constrained by `(message_id, recipient_id)`. The sender does not receive a receipt for their own message.

- **Delivered:** The recipient client explicitly acknowledges receipt of the persisted message through `messages:delivered`. A delivery timestamp is written once. Server fan-out alone is not treated as proof that the user received the event.
- **Read:** The recipient client marks a conversation read through a specific `lastReadMessageId`. That message must belong to the conversation, and the user must still be an active member. The server sets read timestamps for that recipient's outstanding receipts through the selected message in deterministic message order.
- **Unread count:** A derived count of the recipient's receipt rows in that conversation where `read_at IS NULL`. Counts are not separately incremented/decremented, avoiding counter drift. The count is included in the conversation list and updated over `conversation:unread`.

Receipt updates lock the conversation and active membership in a consistent order with message sends and membership changes. This prevents a receipt acknowledgement from racing a member removal and incorrectly retaining authorization.

### In-app notification behavior

The chat UI updates the last-message preview in the conversation list and shows a live unread badge. This is the Phase 6 notification scope. There is no persistent notification inbox, email notification, browser push notification or mobile push delivery.

## Security controls implemented

- Existing Argon2id password hashing and opaque token/session-family model remains in place.
- Access tokens remain in application memory; refresh tokens remain in the existing HttpOnly cookie.
- Socket.IO revalidates the access token/session family against PostgreSQL for every chat event and disconnects the socket when the session is no longer valid.
- Conversation read/typing/receipt actions verify current active membership; user identity comes from the authenticated socket, never the event payload.
- Message writes and receipt writes are persisted in PostgreSQL. Message sends commit before acknowledgement and fan-out.
- Receipt rows are unique per message/recipient, and direct-pair and active-membership constraints remain database-enforced.
- Message send limits remain 60 attempts per user per minute per API process. Typing-start is limited to 30 attempts per user per 10 seconds per API process. These are process-local development controls, not distributed production quotas.
- User-scoped Socket.IO fan-out is selected from current active membership; clients cannot choose arbitrary rooms.

## Encryption and deployment boundary

**No end-to-end encryption is implemented.** Message bodies are stored as plaintext in the application's PostgreSQL database. Do not describe Nexus messages as E2EE or encrypted at the application layer.

TLS/WSS must be configured at the production edge, and the refresh cookie must use the Secure attribute in production. Production proxy configuration, HSTS, CSP, TLS termination, secret management, database disk encryption, backup encryption and key/restore procedures have not been deployed or independently verified in this phase. Therefore, no production encryption-at-rest claim is made. D-11 remains open for deployment verification. If E2EE becomes a requirement, create a threat model and evaluate a reviewed protocol/library; do not design custom cryptography.

## Explicitly deferred

- Message edit/delete, binary uploads/media storage and end-to-end encryption.
- Persistent notification inbox or external push/email notifications.
- Globally consistent presence/typing across multiple API nodes.
- Shared/distributed rate limiting and shared Socket.IO adapter.
- Account, conversation, message and audit retention/deletion policy (D-12).
- Production deployment, browser-driven end-to-end tests, load testing, penetration testing and formal security audit.

The test harness verifies database/API/socket behavior using independent authenticated clients. It does not replace production deployment verification or a formal security assessment.
