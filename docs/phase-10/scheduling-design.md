# Phase 10 — Scheduling and publishing workflow

## Job state model

`queued → processing → succeeded` or `queued → processing → queued` on retryable mock failures, then `failed` after the configured attempt limit. Queued jobs may be cancelled. Failed jobs may be manually retried; this extends the attempt budget by five and preserves attempt history. Succeeded and processing jobs cannot be cancelled.

## Persistence and concurrency

PostgreSQL is the durable queue. The worker claims a single due job using a transaction and a `FOR UPDATE SKIP LOCKED` subquery, atomically changing it to processing and incrementing its attempt count. Multiple worker instances can safely claim distinct jobs. A stale processing lock older than five minutes is recovered on a worker tick.

The job idempotency key is derived from post ID and planner instant, enforced by a unique constraint. This prevents duplicate job creation for the same post/date. The mock publisher has no external side effects; real provider idempotency and recovery guarantees will need provider-specific implementation in Phase 11.

## Retry

Automatic retries use exponential backoff starting at 30 seconds and doubling per attempt. Maximum attempts defaults to five. Safe error codes are recorded without token data or full post content. Failed jobs may be manually retried, retaining previous attempt records and extending the limit by five.

## Mock provider

Normal text succeeds. `[MOCK_FAIL]` in the body deterministically simulates a transient provider failure, used only in test fixtures. The mock stores attempt results and job state; it does not publish to real accounts.

## Worker

The API starts an in-process worker tick every 10 seconds and processes up to 10 due jobs per tick. Shutdown clears the tick. PostgreSQL is the durable queue; this process-local cadence is not a dedicated production worker service and needs deployment review.

## Limits

No live provider API, OAuth, publication side effects, media uploads, or external token handling. Posts may contain external image URLs; provider compatibility is not yet verified. Production worker isolation, provider-level idempotency, delivery receipts and operational alerting remain deferred.
