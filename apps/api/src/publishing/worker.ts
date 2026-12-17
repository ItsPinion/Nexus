import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@nexus/db";

const WORKER_ID = `nexus-worker-${randomUUID()}`;
const RETRY_BASE_MS = 30_000;
const STALE_LEASE_MS = 5 * 60_000;

/**
 * Recovers abandoned leases and executes one deterministic mock publishing job.
 *
 * A processing lease may be reclaimed only after it is stale. Recovery also
 * finishes the corresponding attempt record so the job and its audit history
 * cannot disagree after a process exits between the two writes.
 */
export async function processOnePublishingJob(
  now = new Date(),
): Promise<boolean> {
  const nowIso = now.toISOString();
  const staleBefore = new Date(now.getTime() - STALE_LEASE_MS).toISOString();

  await db.execute(sql`
    WITH stale_jobs AS (
      SELECT id, attempts, max_attempts
      FROM publishing_jobs
      WHERE status = 'processing'
        AND (locked_at IS NULL OR locked_at < ${staleBefore})
      FOR UPDATE SKIP LOCKED
    ),
    recovered_jobs AS (
      UPDATE publishing_jobs AS job
      SET
        status = CASE
          WHEN stale_jobs.attempts >= stale_jobs.max_attempts
            THEN 'failed'::publishing_job_status
          ELSE 'queued'::publishing_job_status
        END,
        next_run_at = ${nowIso},
        locked_at = NULL,
        locked_by = NULL,
        last_error = 'WORKER_INTERRUPTED',
        updated_at = ${nowIso}
      FROM stale_jobs
      WHERE job.id = stale_jobs.id
      RETURNING job.id, stale_jobs.attempts
    )
    UPDATE publishing_attempts AS attempt
    SET
      result = 'failed',
      finished_at = ${nowIso},
      safe_error = 'WORKER_INTERRUPTED'
    FROM recovered_jobs
    WHERE attempt.job_id = recovered_jobs.id
      AND attempt.attempt_number = recovered_jobs.attempts
      AND attempt.result = 'processing'
  `);

  const claimed = await db.transaction(async (tx) => {
    const rows = await tx.execute(sql`
      UPDATE publishing_jobs
      SET
        status = 'processing',
        locked_at = ${nowIso},
        locked_by = ${WORKER_ID},
        attempts = attempts + 1,
        updated_at = ${nowIso}
      WHERE id = (
        SELECT id
        FROM publishing_jobs
        WHERE status = 'queued'
          AND next_run_at <= ${nowIso}
        ORDER BY next_run_at, created_at
        FOR UPDATE SKIP LOCKED
        LIMIT 1
      )
      RETURNING *
    `);
    const job = rows[0] as Record<string, unknown> | undefined;
    if (!job) return undefined;

    // Claim and audit creation are atomic: a process cannot strand a job
    // in processing without the corresponding attempt record.
    await tx.execute(sql`
      INSERT INTO publishing_attempts (
        job_id,
        attempt_number,
        result,
        started_at
      )
      VALUES (
        ${String(job.id)},
        ${Number(job.attempts)},
        'processing',
        ${nowIso}
      )
    `);

    return job;
  });

  if (!claimed) return false;

  const id = String(claimed.id);
  const postId = String(claimed.post_id);
  const attempt = Number(claimed.attempts);
  const maxAttempts = Number(claimed.max_attempts);
  const idempotencyKey = String(claimed.idempotency_key);


  try {
    // The mock provider intentionally fails posts containing this marker.
    const [post] = (await db.execute(sql`
      SELECT id, body, targets
      FROM posts
      WHERE id = ${postId}
    `)) as unknown as Array<{
      id: string;
      body: string;
      targets: string[];
    }>;

    if (!post) throw new Error("POST_NOT_FOUND");
    if (post.body.includes("[MOCK_FAIL]")) {
      throw new Error("MOCK_PROVIDER_TEMPORARY_FAILURE");
    }

    const finishedAt = new Date().toISOString();
    await db.execute(sql`
      UPDATE publishing_attempts
      SET
        result = 'succeeded',
        finished_at = ${finishedAt},
        safe_error = NULL
      WHERE job_id = ${id}
        AND attempt_number = ${attempt}
    `);
    await db.execute(sql`
      UPDATE publishing_jobs
      SET
        status = 'succeeded',
        locked_at = NULL,
        locked_by = NULL,
        last_error = NULL,
        updated_at = ${finishedAt}
      WHERE id = ${id}
        AND idempotency_key = ${idempotencyKey}
        AND locked_by = ${WORKER_ID}
    `);

    console.info("Mock publish succeeded", { jobId: id, attempt });
  } catch (error) {
    const safeError =
      error instanceof Error
        ? error.message.slice(0, 80)
        : "MOCK_PROVIDER_FAILURE";
    const finalAttempt = attempt >= maxAttempts;
    const retryDelayMs =
      RETRY_BASE_MS * 2 ** Math.max(0, attempt - 1);
    const failedAt = new Date().toISOString();
    const nextRunAt = new Date(Date.now() + retryDelayMs).toISOString();

    await db.execute(sql`
      UPDATE publishing_attempts
      SET
        result = 'failed',
        finished_at = ${failedAt},
        safe_error = ${safeError}
      WHERE job_id = ${id}
        AND attempt_number = ${attempt}
    `);
    await db.execute(sql`
      UPDATE publishing_jobs
      SET
        status = ${finalAttempt ? "failed" : "queued"},
        next_run_at = ${nextRunAt},
        locked_at = NULL,
        locked_by = NULL,
        last_error = ${safeError},
        updated_at = ${failedAt}
      WHERE id = ${id}
        AND idempotency_key = ${idempotencyKey}
        AND locked_by = ${WORKER_ID}
    `);

    console.warn("Mock publish failed", {
      jobId: id,
      attempt,
      retry: !finalAttempt,
      error: safeError,
    });
  }

  return true;
}

export async function processDueJobs(maxJobs = 20): Promise<number> {
  if (!Number.isSafeInteger(maxJobs) || maxJobs < 1 || maxJobs > 500) {
    throw new Error("maxJobs must be an integer from 1 to 500.");
  }

  let processed = 0;
  for (let index = 0; index < maxJobs; index += 1) {
    const worked = await processOnePublishingJob();
    if (!worked) break;
    processed += 1;
  }

  return processed;
}
