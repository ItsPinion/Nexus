# Phase 3 — Authentication and User Management Design

**Historical implementation status:** Completed and runtime-tested on 1 December 2026; superseded by the Clerk migration on 17 December 2026.
**Approval boundary:** The original implementation used Nexus-owned credentials and sessions. It is retained as engineering history only and no longer describes the current runtime. See ADR-028 and migration 0011_clerk_auth for the current identity architecture. This is not formal project-head or department approval of the overall Phase 1 scope.

## Account model

Registration accepts `displayName`, `email`, and `password`. Display names are trimmed and limited to 2–80 characters. Email addresses are trimmed, validated, limited to 254 characters, and normalized to lowercase before persistence. Passwords are 12–128 characters; spaces and passphrases are supported, and no composition rules are imposed. Passwords are never trimmed or stored in plaintext.

Public registration always assigns the `user` role. The existing `user` and `admin` enum is retained. No public admin creation, role-update endpoint, admin UI, or admin ownership bypass is implemented. The profile API exposes only the authenticated user's profile and allows only `displayName` to change. Email change, email verification, password reset, account deletion/deactivation, and privileged admin workflows are deferred pending product/department policy decisions.

## Password and token security

Passwords are hashed with Argon2id using memory cost 19,456 KiB, two iterations, and parallelism one. This is the selected OWASP baseline. Password verification failures are generic. A dummy Argon2id hash is verified for unknown accounts so that missing-user and wrong-password responses follow the same path.

Access and refresh credentials are opaque 32-byte cryptographically random tokens encoded using base64url. Only SHA-256 hashes are stored in PostgreSQL; raw tokens are not persisted.

- Access token: 15-minute lifetime. Returned after login/refresh and sent as an HTTP Bearer token. The frontend keeps it in React memory only.
- Refresh token: 7-day rolling lifetime. Delivered only in an HttpOnly cookie named `nexus_refresh`, scoped to `/api/v1/auth`, with `SameSite=Lax`. The cookie is Secure when `NODE_ENV=production`.
- Refresh rotation: every successful refresh marks the old session generation as rotated and inserts the next generation into the same token family.
- Reuse detection: presenting an already-rotated refresh token revokes every active session generation in that family. Expired refresh sessions also revoke their family.
- Logout: revokes the family associated with the refresh cookie and expires the cookie.

The `sessions` table is additive and references `users` with `ON DELETE CASCADE`. It stores family/user IDs, unique access/refresh token hashes, expiries, rotation/revocation timestamps and creation time. Indexes support user/family lookup and expiry queries.

## CSRF, origin and rate-limit controls

Cookie-backed registration, login, refresh and logout requests require an exact `Origin` match with configured `WEB_ORIGIN`. Profile PATCH requests apply the same check. The API CORS policy allows the configured web origin, credentials, and only the required JSON/Authorization headers and methods. Refresh cookies are not readable by frontend JavaScript.

The initial rate limiter is in-memory and single-process:

| Operation             | Limit | Window                   |
| --------------------- | ----: | ------------------------ |
| Failed login attempts |    10 | 15 minutes per client IP |
| Registration attempts |     5 | 1 hour per client IP     |

Rate-limited responses return HTTP 429 with `Retry-After`. Login failures return one generic 401 message. The Node adapter's socket remote address is used; untrusted forwarded-IP headers are not accepted. Before horizontally scaling or running multiple API replicas, replace the in-memory limiter with a shared store and configure trusted proxy handling explicitly.

Production deployment must use HTTPS and a frontend/API deployment arrangement compatible with the selected `SameSite=Lax` cookie policy. Set `WEB_ORIGIN` to the exact trusted frontend origin.

## HTTP API

All application routes use the `/api/v1` prefix and the standard request-ID success/error envelopes.

| Method | Route                   | Authentication          | Behavior                                                  |
| ------ | ----------------------- | ----------------------- | --------------------------------------------------------- |
| POST   | `/api/v1/auth/register` | Origin check            | Create a normal user; returns 201 and safe profile data   |
| POST   | `/api/v1/auth/login`    | Origin check            | Verify credentials, issue access token and refresh cookie |
| POST   | `/api/v1/auth/refresh`  | Refresh cookie + Origin | Rotate refresh generation and issue a new access token    |
| POST   | `/api/v1/auth/logout`   | Refresh cookie + Origin | Revoke the current token family and clear cookie          |
| GET    | `/api/v1/users/me`      | Bearer access token     | Read the authenticated user's profile                     |
| PATCH  | `/api/v1/users/me`      | Bearer token + Origin   | Update only `displayName`                                 |

Socket.IO reads the access token from `socket.handshake.auth.accessToken` and calls the same database-backed token verifier as the HTTP middleware. Missing, expired, rotated or revoked tokens are rejected before the connection handler runs. Tokens are not accepted from the URL query string.

## Verification and remaining boundaries

The isolated Phase 3 suite reports 20/20 verification gates and 30/30 automated API/database tests passing. It applies both migrations to a fresh PostgreSQL database; exercises registration, normalization, hashing, generic login failures, cookie flags, profile ownership, role-escalation rejection, Origin checks, rate limits, refresh rotation/replay, expiry, logout, and real Socket.IO client handshakes; and verifies workspace type-checks, builds, API liveness/readiness, and graceful shutdown.

This is feature verification, not a formal penetration test, independent security audit, load test, or production deployment certification. Email-based account recovery and verification are not implemented. The in-memory limiter is not suitable as a distributed production control.
