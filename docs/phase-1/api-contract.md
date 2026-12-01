# REST API Contract — Draft v1

**Status:** Provisional design contract. Phase 5 conversation routes below are implemented; other proposed feature routes remain design-only.

**Base path:** `/api/v1` (implemented)

## Conventions

- HTTP framework: Hono on Node.js.
- Content type: `application/json` for request/response bodies.
- Authentication: bearer access token for protected routes; actual token/session strategy is finalized in the authentication design.
- Validation: Zod schemas at request boundaries; unknown fields rejected or stripped consistently.
- Identifiers: UUID strings.
- Timestamps: ISO 8601 UTC strings. User-facing timezone is a presentation concern; scheduled jobs store an unambiguous instant plus the intended timezone where needed.
- Pagination: cursor-based for message/history and potentially large lists. Response metadata includes `nextCursor` and `hasMore`.
- Sorting: stable deterministic order; message history ordered by creation timestamp plus unique ID tie-breaker.
- Ownership and conversation membership are checked server-side.

## Response envelope

Successful response:

```json
{
  "data": {},
  "meta": {
    "requestId": "request-id"
  }
}
```

Error response:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be validated.",
    "details": [],
    "requestId": "request-id"
  }
}
```

Do not expose stack traces, SQL, secrets, provider tokens or password hashes.

## HTTP status conventions

| Status | Meaning              | Use                                                         |
| ------ | -------------------- | ----------------------------------------------------------- |
| 200    | Success              | Read/update or action completed                             |
| 201    | Created              | New resource created                                        |
| 202    | Accepted             | Asynchronous operation accepted, not yet complete           |
| 204    | No content           | Successful deletion/action with no body                     |
| 400    | Bad request          | Malformed or invalid request structure                      |
| 401    | Unauthenticated      | Missing, invalid, expired or revoked authentication         |
| 403    | Forbidden            | Authenticated actor lacks permission                        |
| 404    | Not found            | Resource absent or intentionally hidden by ownership policy |
| 409    | Conflict             | Duplicate email, conflicting state or idempotency conflict  |
| 422    | Unprocessable entity | Well-formed input violates a business rule                  |
| 429    | Rate limited         | Request quota exceeded                                      |
| 500    | Internal failure     | Unexpected server failure; generic response only            |
| 503    | Unavailable          | Required dependency/provider currently unavailable          |

## Proposed endpoint inventory

All paths below are proposed. Request/response fields will be formalized with shared Zod schemas during implementation.

| Method | Path                                  | Purpose                                      | Auth               |
| ------ | ------------------------------------- | -------------------------------------------- | ------------------ |
| POST   | `/auth/register`                      | Create account                               | Public             |
| POST   | `/auth/login`                         | Create session                               | Public             |
| POST   | `/auth/refresh`                       | Rotate/refresh session                       | Refresh credential |
| POST   | `/auth/logout`                        | Revoke current session                       | Authenticated      |
| GET    | `/users/me`                           | Read own profile                             | Authenticated      |
| PATCH  | `/users/me`                           | Update editable profile fields               | Authenticated      |
| GET    | `/social-accounts`                    | List own connected accounts                  | Authenticated      |
| POST   | `/social-accounts/:provider/connect`  | Start provider/mock connection               | Authenticated      |
| GET    | `/social-accounts/:provider/callback` | Provider callback                            | State validated    |
| DELETE | `/social-accounts/:id`                | Disconnect own account                       | Authenticated      |
| GET    | `/analytics/summary`                  | Read summary for an owned account/date range | Authenticated      |
| GET    | `/analytics/metrics`                  | Read normalized metric history               | Authenticated      |
| GET    | `/posts`                              | List own drafts/posts                        | Authenticated      |
| POST   | `/posts`                              | Create draft                                 | Authenticated      |
| GET    | `/posts/:id`                          | Read an owned post                           | Authenticated      |
| PATCH  | `/posts/:id`                          | Update an owned draft                        | Authenticated      |
| DELETE | `/posts/:id`                          | Delete/cancel draft                          | Authenticated      |
| POST   | `/posts/:id/schedule`                 | Schedule eligible post                       | Authenticated      |
| POST   | `/posts/:id/publish`                  | Publish if provider capability permits       | Authenticated      |
| GET    | `/conversations`                      | List conversations for current user          | Authenticated      |
| POST   | `/conversations`                      | Create/find direct or group conversation     | Authenticated      |
| GET    | `/conversations/:id/messages`         | Cursor-paginated message history             | Member             |
| POST   | `/conversations/:id/messages`         | Optional HTTP fallback for send              | Member             |
| PATCH  | `/conversations/:id/members`          | Apply permitted membership changes           | Authorized member  |
| GET    | `/notifications`                      | List own notifications                       | Authenticated      |
| POST   | `/notifications/:id/read`             | Mark own notification read                   | Authenticated      |

## Idempotency and concurrency

- Message sends require a client-generated unique message ID or idempotency key. Retrying the same identifier returns the original result.
- Scheduled job creation/claiming must be protected by database uniqueness and/or transactional worker locking.
- Provider publishing retries must use provider idempotency when available; otherwise reconciliation is required before retry.
- Concurrent updates use a documented conflict strategy, potentially an `updatedAt` version check.

## Security and operational requirements

- Rate-limit registration/login and sensitive provider callbacks.
- Validate OAuth `state` and redirect destinations.
- Never accept user ID/role ownership from a client as authoritative.
- Use safe generic authentication errors.
- Include a request ID in logs and responses.
- Keep secrets and message bodies out of routine logs.
- Configure production CORS allowlists and HTTPS; local development origins are not production defaults.

## Open API decisions

- Access/refresh token format, storage, rotation and cookie versus bearer transport.
- Exact registration/profile fields and password policy.
- Whether the message HTTP send endpoint is needed, or Socket.IO is the only send interface.
- Pagination defaults and maximum page sizes.
- Rate limits per route and provider.
- Whether API paths and envelope are accepted as written.

## Implemented chat routes and collaboration fields (provisional contract)

All routes require a valid bearer access token.

| Method | Path                                                   | Behavior                                                                                                                                                                                    |
| ------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | /api/v1/conversations                                  | Return up to 100 active conversations with member summaries, last message and derived per-user unreadCount                                                                                  |
| POST   | /api/v1/conversations                                  | Create/find a direct conversation with a direct kind and participantId UUID, or create a group with a group kind, title and participantIds UUID array; newly requested resources return 201 |
| GET    | /api/v1/conversations/:id/messages?limit=50&cursor=... | Return messages in chronological page order, plus nextCursor and hasMore; limit 1–100                                                                                                       |
| PATCH  | /api/v1/conversations/:id/members                      | Owner-only add, remove, or transfer_owner operation                                                                                                                                         |
| POST   | /api/v1/conversations/:id/leave                        | Leave a group as a non-owner; direct conversations are persistent; an owner must transfer ownership first                                                                                   |

Membership checks hide inaccessible conversations as 404. The actor is always taken from the authenticated session. The API uses the existing data/meta requestId success envelope and structured error envelope. Message sends and collaboration receipts use Socket.IO; REST remains responsible for conversation management and message history. No message/conversation deletion or edit route is implemented. Unread counts are included in the conversation-list response and derived from persisted message receipts.
