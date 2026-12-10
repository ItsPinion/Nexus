import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import {
  closeDatabase,
  db,
  posts,
  publishingAttempts,
  publishingJobs,
  users,
} from "@nexus/db";
import { registerUser } from "../auth/service.js";
import { processOnePublishingJob } from "./worker.js";

const email = `worker-recovery-${randomUUID()}@example.test`;

test("publishing worker recovers a stale processing lease after an interrupted worker", async () => {
  const user = await registerUser({
    displayName: "Worker Recovery Test",
    email,
    password: "worker recovery test passphrase",
  });
  assert.ok(user);

  const now = new Date();
  const [post] = await db
    .insert(posts)
    .values({
      userId: user.id,
      title: "Recovery test",
      body: "A persisted job should survive a worker restart.",
      targets: [],
      plannedAt: new Date(now.getTime() + 60_000),
      timezone: "UTC",
      status: "planned",
    })
    .returning();
  assert.ok(post);

  const [job] = await db
    .insert(publishingJobs)
    .values({
      postId: post.id,
      userId: user.id,
      scheduledAt: now,
      nextRunAt: now,
      idempotencyKey: `worker-recovery:${post.id}:${randomUUID()}`,
    })
    .returning();
  assert.ok(job);

  await db
    .update(publishingJobs)
    .set({
      status: "processing",
      attempts: 0,
      lockedAt: new Date(now.getTime() - 6 * 60_000),
      lockedBy: "worker-that-crashed",
      nextRunAt: new Date(now.getTime() - 10_000),
    })
    .where(eq(publishingJobs.id, job.id));

  assert.equal(await processOnePublishingJob(now), true);

  const [recovered] = await db
    .select()
    .from(publishingJobs)
    .where(eq(publishingJobs.id, job.id));
  assert.equal(recovered?.status, "succeeded");
  assert.equal(recovered?.attempts, 1);
  assert.equal(recovered?.lockedAt, null);
  assert.equal(recovered?.lockedBy, null);
  assert.equal(recovered?.lastError, null);

  const attempts = await db
    .select()
    .from(publishingAttempts)
    .where(eq(publishingAttempts.jobId, job.id));
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0]?.result, "succeeded");
});

after(async () => {
  await db.delete(users).where(eq(users.email, email));
  await closeDatabase();
});
