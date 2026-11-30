# Socket.IO Event Contract — Draft v1

**Status:** Design contract only. Socket.IO server scaffold exists; these application chat events are not yet implemented.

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

| Room                            | Purpose                              | Membership rule                          |
| ------------------------------- | ------------------------------------ | ---------------------------------------- |
| `user:{userId}`                 | Notifications and user-level updates | Server joins after authentication        |
| `conversation:{conversationId}` | Messages, typing and receipts        | Server joins only after membership check |

Clients must not be allowed to join arbitrary rooms by supplying an ID. The server derives and validates room access.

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
5. Server emits `message:new` to authorized conversation members.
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
- Rate-limit typing and message events.
- Do not log message bodies, access tokens or private payload content by default.
- Remove socket subscriptions and room membership when access is revoked.

## Pending product semantics

- Whether message edits/deletes exist.
- Exact delivered/read definition and whether delivered receipts are persisted.
- Presence privacy and last-seen visibility.
- Group moderator/owner permissions.
- Typing indicator expiry and rate limits.
- Whether notifications include non-chat events in the first release.
