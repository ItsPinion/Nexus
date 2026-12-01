# Socket.IO Event Contract — Draft v1

**Status:** Provisional contract. The authenticated Phase 5 conversation-validation and message events are implemented; Phase 6 collaboration events remain design-only.

## Connection and authentication

- Transport: Socket.IO attached to the Node HTTP server used by Hono.
- Namespace: default namespace initially; use separate namespaces only if a requirement justifies them.
- Client authentication: send the approved access credential in the Socket.IO handshake `auth` payload. Do not put long-lived secrets in query strings.
- Server verifies identity and session state before accepting application events.
- Invalid/expired credentials produce a `connect_error` with a safe machine-readable code.
- Reconnect must re-authenticate; revocation should invalidate or disconnect affected sockets.
- A user may have multiple concurrent socket sessions.

Proposed handshake:

```ts
io(url, {
  auth: { accessToken: "<short-lived-access-token>" },
});
```

## Room model

| Room            | Purpose                              | Membership rule                   |
| --------------- | ------------------------------------ | --------------------------------- |
| `user:{userId}` | Notifications and user-level updates | Server joins after authentication |

Phase 5 intentionally uses user-scoped fan-out rather than persistent conversation rooms. The server selects recipients from the current active-membership rows on each committed message and emits to their authenticated user rooms. Clients cannot select or join arbitrary rooms.

## Client-to-server events

| Event                | Payload                                     | Required authorization                                      | Acknowledgement                 |
| -------------------- | ------------------------------------------- | ----------------------------------------------------------- | ------------------------------- |
| `conversation:join`  | `{ conversationId }`                        | Authenticated current member                                | `{ ok, code? }`                 |
| `message:send`       | `{ conversationId, clientMessageId, body }` | Authenticated current member                                | Persisted message or safe error |
| `message:read`       | `{ conversationId, lastReadMessageId }`     | Authenticated current member; actor is derived from session | Updated receipt or safe error   |
| `typing:start`       | `{ conversationId }`                        | Authenticated current member                                | Optional acknowledgement        |
| `typing:stop`        | `{ conversationId }`                        | Authenticated current member                                | Optional acknowledgement        |
| `presence:subscribe` | `{ userIds }`                               | Authenticated; only permitted contacts/conversation peers   | Authorized subscription result  |

## Server-to-client events

| Event                  | Payload                                                   | Notes                                                  |
| ---------------------- | --------------------------------------------------------- | ------------------------------------------------------ |
| `message:new`          | Persisted message summary                                 | Sent to authorized conversation room after persistence |
| `message:receipt`      | Message ID, recipient ID, delivered/read state, timestamp | Never impersonate a different recipient                |
| `conversation:typing`  | User ID, conversation ID, active flag, expiry             | Ephemeral, auto-expires                                |
| `presence:changed`     | User ID, online/offline state, optional last-seen         | Visibility follows privacy policy                      |
| `notification:new`     | Notification ID, type, safe summary                       | Sent to the owner's user room                          |
| `conversation:updated` | Conversation ID, safe metadata                            | Broadcast only to current members                      |

## Message delivery sequence

1. Client sends `message:send` with a stable `clientMessageId`.
2. Server verifies identity and current conversation membership.
3. Server validates and persists the message transactionally.
4. Server acknowledges the sender with the persisted message ID and timestamp.
5. Server emits `message:new` to the authenticated user rooms of current active members.
6. Delivery/read receipts are recorded separately and are idempotent.

Persist-before-ack is required. Do not acknowledge a message as successfully sent before durable persistence succeeds.

## Error and retry conventions

- Acknowledgement shape: `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.
- Event payloads are validated with shared schemas.
- Use stable error codes such as `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, and `INTERNAL_ERROR`.
- Retries of a message with the same `clientMessageId` must not create duplicate rows.
- Reconnection reloads missed messages through the history API; Socket.IO event delivery alone is not a durable history mechanism.

## Security invariants

- Authenticate the socket connection.
- Authorize every event independently; a previously joined room is not sufficient after membership revocation.
- Derive the acting user from the verified session, never from a client-supplied `userId`.
- Rate-limit message sends (current baseline: 60 attempts per user per minute per API process); add typing-event limits if typing is introduced in Phase 6.
- Do not log message bodies, access tokens or private payload content by default.
- Message fan-out uses current active membership and authenticated user rooms; no persistent conversation-room subscription exists in Phase 5.

## Pending product semantics

- Whether message edits/deletes exist.
- Exact delivered/read definition and whether delivered receipts are persisted.
- Presence privacy and last-seen visibility.
- Future moderator permissions beyond the Phase 5 owner/member model.
- Typing indicator expiry and rate limits.
- Whether notifications include non-chat events in the first release.

## Phase 5 implemented messaging behavior

The implemented client-to-server events are conversation:join and message:send. The former validates the current active membership and acknowledges an authorized conversation; no client-supplied room join is accepted. A message payload contains conversationId, clientMessageId and body, where both identifiers are UUIDs and the trimmed body is 1–5,000 characters. The sender identity is derived from the authenticated socket. The server revalidates the access token/session family against PostgreSQL for each chat event; handshake authentication alone is not treated as sufficient after token expiry or revocation.

The server writes the message and updates the conversation timestamp inside a PostgreSQL transaction. It acknowledges only after commit, then emits message:new to each active participant's server-managed user:{userId} room. This user-room fan-out avoids delivering future messages to a member removed from a group while their socket remains connected. Clients load durable history through the REST API after connection/reconnection; Socket.IO delivery is not treated as a message queue or history store.

The current process-local per-user send limiter allows 60 message-send attempts per 60-second window. This is a development baseline, not a distributed quota. RATE_LIMITED acknowledgements include retryAfterSeconds. Presence, typing, receipts, unread states and notifications remain Phase 6 work.
