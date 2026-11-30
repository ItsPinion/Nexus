# Test and Verification Log

Record the exact command, test environment, scope, result, and date. A successful build is not evidence that a feature works end-to-end.

## Baseline checks — 30 November 2026

Environment observed: Linux development machine, Node.js 24.21.0, pnpm 10.x via Corepack.

| Check                       | Command / evidence                       | Result                                              |
| --------------------------- | ---------------------------------------- | --------------------------------------------------- |
| Dependency installation     | corepack pnpm install                    | Passed                                              |
| Workspace TypeScript checks | corepack pnpm -r typecheck               | Passed for web, API, DB, and shared packages        |
| Frontend production build   | corepack pnpm --filter @nexus/web build  | Passed                                              |
| API production build        | corepack pnpm --filter @nexus/api build  | Passed                                              |
| API health endpoint         | curl http://localhost:3000/health        | Returned JSON with status: ok                       |
| Socket.IO polling handshake | curl /socket.io/?EIO=4&transport=polling | Returned Engine.IO open handshake with a session ID |

These are scaffold-level checks. They do not verify authenticated users, persistence, message delivery between multiple clients, scheduling, or social provider integration.

## Not yet tested

- PostgreSQL container startup, connection, migrations, backup/restore.
- Registration, login, token refresh, logout, and authorization.
- Socket authentication, direct/group message persistence, reconnect behavior, ordering, and access control.
- Presence and read receipts across multiple clients.
- Social OAuth, metrics normalization, provider rate limits, and publishing.
- Scheduled-job execution, retries, idempotency, and timezone edge cases.
- Browser-level, accessibility, load, security, and end-to-end tests.

## Test entry template

| Date       | Test ID / feature | Environment | Command or steps | Expected result | Actual result | Status  | Evidence |
| ---------- | ----------------- | ----------- | ---------------- | --------------- | ------------- | ------- | -------- |
| YYYY-MM-DD |                   |             |                  |                 |               | Pending |          |

Never mark a test as passed without recording what was run and what was observed.
