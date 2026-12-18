# Socket.IO Event Contract — Draft v1

**Status:** Provisional contract. Authenticated Phase 5 messaging and Phase 6 collaboration events are implemented; formal Phase 1 project-head/department sign-off remains pending.

## Connection and authentication

- Transport: Socket.IO attached to the Node HTTP server used by Hono.
- Namespace: default namespace initially; use separate namespaces only if a requirement justifies them.
- Client authentication: send the short-lived access credential in the Socket.IO handshake `auth` payload. Do not put long-lived secrets in query strings.
- The server verifies identity and session state before accepting the connection.
- Invalid/expired credentials produce a `connect_error` with a safe machine-readable code.
- Reconnect must re-authenticate; refresh-token rotation/revocation invalidates the previous access token. If a connected socket presents an expired/revoked session on a chat event, the server rejects the event and disconnects the socket.
- A user may have multiple concurrent socket sessions. The server tracks multiple sockets per user for in-process presence.

Proposed handshake:

```ts
io(url, {
  auth: { accessToken: "<short-lived-access-token>" },
});
```

The server also revalidates the access token/session family against PostgreSQL for every chat event. A successful handshake alone is not sufficient after expiry, rotation or revocation.

## Room model

| Room            | Purpose                              | Membership rule                   |
| --------------- | ------------------------------------ | --------------------------------- |
| `user:{userId}` | Notifications and user-level updates | Server joins after authentication |

Phase 5/6 intentionally uses user-scoped fan-out rather than persistent conversation rooms. On each message/typing/receipt action, the server derives eligible recipients from current active memberships. Clients cannot select or join arbitrary rooms.

## Client-to-server events

| Event                | Payload                                     | Required authorization                                            | Acknowledgement                 |
| -------------------- | ------------------------------------------- | ----------------------------------------------------------------- | ------------------------------- |
| `conversation:join`  | `{ conversationId }`                        | Authenticated current member                                      | `{ ok, data? / error? }`        |
| `message:send`       | `{ conversationId, clientMessageId, body }` | Authenticated current member                                      | Persisted message or safe error |
| `messages:delivered` | `{ messageIds }`                            | Recipient must be an active member of each message's conversation | Recorded count or safe error    |
| `message:read`       | `{ conversationId, lastReadMessageId }`     | Authenticated current member; actor derived from session          | Updated count or safe error     |
| `typing:start`       | `{ conversationId }`                        | Authenticated current member                                      | Expiry or safe error            |
| `typing:stop`        | `{ conversationId }`                        | Authenticated current member                                      | Stopped or safe error           |

## Server-to-client events

| Event                 | Payload                                                                      | Notes                                                   |
| --------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------- |
| `message:new`         | Persisted message summary                                                    | Sent after commit to current active members' user rooms |
| `message:receipt`     | Message ID, conversation ID, sender/recipient IDs, delivered/read timestamps | Sent to the original sender                             |
| `presence:sync`       | Online/offline state for shared-conversation peers                           | Sent to the connecting/authorized socket                |
| `presence:changed`    | User ID and online/offline state                                             | Visible only to active conversation peers               |
| `conversation:typing` | User ID, conversation ID and active flag                                     | Ephemeral; expires automatically                        |
| `conversation:unread` | Conversation ID and derived unread count                                     | Sent to the affected recipient                          |

## Message send and receipt semantics

1. The client sends `message:send` with a stable UUID `clientMessageId`.
2. The server revalidates the session and current conversation membership.
3. The server persists the message, receipt rows and conversation timestamp in a PostgreSQL transaction.
4. The sender is acknowledged only after commit.
5. The server emits `message:new` to the authenticated user rooms of currently active conversation members.
6. The recipient client sends `messages:delivered` after receiving the event or loading the message from history. The delivered timestamp records explicit client acknowledgement, not merely server fan-out.
7. The recipient sends `message:read` with a last-read message UUID. The server validates that message belongs to the conversation and marks outstanding receipts through that message as read.

Unread count is derived from receipt rows for that recipient/conversation where `read_at IS NULL`. The sender does not get a receipt for their own message. Receipt updates and message/member mutations lock the conversation first to serialize state changes.

## Presence and typing semantics

- A user is online while at least one authenticated socket for that user is connected to this API process. Multiple tabs/devices are tracked separately; the user becomes offline after the final socket disconnects.
- Presence is visible to users who share an active conversation. It is in-memory and process-local; a shared store and Socket.IO adapter are required for globally consistent multi-node deployment.
- Typing state is aggregated per user/conversation, visible only to other active members, expires after 3.5 seconds and is removed when the contributing sockets disconnect.
- Message send is limited to 60 attempts per user per 60 seconds per API process. Typing start is limited to 30 attempts per user per 10 seconds per API process. These are development baselines, not distributed quotas.

## Error and retry conventions

- Acknowledgement shape: `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.
- Event payloads are validated with Zod schemas at the boundary.
- Use stable safe error codes such as `UNAUTHENTICATED`, `CONVERSATION_NOT_FOUND`, `VALIDATION_ERROR`, `IDEMPOTENCY_CONFLICT`, `RATE_LIMITED` and `INTERNAL_ERROR`.
- Retries of a message with the same sender/client UUID do not create duplicate rows; using the same ID with different content returns a conflict.
- Reconnection reloads missed messages through the history API; Socket.IO event delivery alone is not a durable history mechanism.

## Security invariants

- Authenticate the socket connection and revalidate the database-backed session on every chat event.
- Authorize every event independently; a previously connected socket is not sufficient after membership revocation.
- Derive the acting user from the verified session, never from a client-supplied `userId`.
- Check active conversation membership before history, message, receipt, typing or membership-sensitive operations.
- Do not log message bodies, access tokens or private payload content by default.
- Fan-out uses server-derived active recipient IDs and authenticated user rooms.

## Deferred product and deployment semantics

- Message edit/delete and binary attachments/uploads and dedicated media storage are excluded; messages may carry optional external image URLs.
- There is no persistent notification inbox or external push/email notification service; unread badges and live previews are the current in-app notification scope.
- Deployment-wide presence/typing and distributed rate limits require shared infrastructure.
- **Transport/storage encryption boundary (D-11):** Vercel states that every deployment is served over HTTPS with automatically issued SSL certificates; Neon states that public/private network traffic is protected with TLS 1.2+ and stored data is encrypted at rest with AES-256. These are provider-managed controls, not application-layer message encryption. HSTS/CSP response-header configuration, the exact production cookie attributes, backup/restore procedures and any independent security assessment must be verified separately. See [Vercel security](https://vercel.com/docs/security) and [Neon security](https://neon.com/security).
- Application-layer encryption and E2EE are not implemented or claimed.
- Account/conversation/message/audit retention and deletion remain pending under D-12.
