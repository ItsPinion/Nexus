import { Hono } from "hono";
import { and, eq, inArray } from "drizzle-orm";
import { db, posts, publishingJobs, publishingAttempts } from "@nexus/db";
import { requireAuth, type RequireAuthMiddleware } from "../auth/middleware.js";
import { apiEnv } from "../env.js";
import { errorResponse, successResponse, type ApiVariables } from "../http.js";

export function createPublishingRoutes(
  authMiddleware: RequireAuthMiddleware = requireAuth,
) {
  const routes = new Hono<{ Variables: ApiVariables }>();
  routes.use("*", authMiddleware);
  routes.get("/jobs", async (c) => {
    const u = c.get("currentUser")!;
    const jobs = await db
      .select()
      .from(publishingJobs)
      .where(eq(publishingJobs.userId, u.id))
      .orderBy(publishingJobs.scheduledAt);
    const attempts = jobs.length
      ? await db
          .select()
          .from(publishingAttempts)
          .where(
            inArray(
              publishingAttempts.jobId,
              jobs.map((j) => j.id),
            ),
          )
      : [];
    return successResponse(c, {
      jobs: jobs.map((j) => ({
        ...j,
        attemptHistory: attempts.filter((a) => a.jobId === j.id),
      })),
    });
  });
  routes.post("/schedule/:postId", async (c) => {
    if (c.req.header("origin") !== apiEnv.WEB_ORIGIN)
      return errorResponse(
        c,
        403,
        "ORIGIN_NOT_ALLOWED",
        "This request origin is not allowed.",
      );
    const u = c.get("currentUser")!;
    const id = c.req.param("postId");
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, id), eq(posts.userId, u.id)))
      .limit(1);
    if (!post)
      return errorResponse(c, 404, "POST_NOT_FOUND", "Draft not found.");
    if (!post.plannedAt)
      return errorResponse(
        c,
        400,
        "POST_NOT_PLANNED",
        "Set a future planner date before queueing.",
      );
    if (post.plannedAt.getTime() <= Date.now())
      return errorResponse(
        c,
        400,
        "PLANNED_TIME_IN_PAST",
        "The planner date must be in the future.",
      );
    if (!Array.isArray(post.targets) || post.targets.length === 0)
      return errorResponse(
        c,
        400,
        "TARGET_REQUIRED",
        "Select at least one account before scheduling.",
      );
    const key = `post:${post.id}:${post.plannedAt.toISOString()}`;
    const [existing] = await db
      .select()
      .from(publishingJobs)
      .where(eq(publishingJobs.idempotencyKey, key))
      .limit(1);
    if (existing)
      return errorResponse(
        c,
        409,
        "JOB_ALREADY_EXISTS",
        "This post and planner date already have a publishing job.",
      );
    const [job] = await db
      .insert(publishingJobs)
      .values({
        postId: post.id,
        userId: u.id,
        scheduledAt: post.plannedAt,
        nextRunAt: post.plannedAt,
        idempotencyKey: key,
      })
      .returning();
    return successResponse(c, { job });
  });
  routes.post("/jobs/:id/cancel", async (c) => {
    if (c.req.header("origin") !== apiEnv.WEB_ORIGIN)
      return errorResponse(
        c,
        403,
        "ORIGIN_NOT_ALLOWED",
        "This request origin is not allowed.",
      );
    const u = c.get("currentUser")!;
    const id = c.req.param("id");
    const [job] = await db
      .select()
      .from(publishingJobs)
      .where(and(eq(publishingJobs.id, id), eq(publishingJobs.userId, u.id)))
      .limit(1);
    if (!job) return errorResponse(c, 404, "JOB_NOT_FOUND", "Job not found.");
    if (job.status !== "queued")
      return errorResponse(
        c,
        409,
        "JOB_NOT_CANCELLABLE",
        "Only queued jobs can be cancelled.",
      );
    await db
      .update(publishingJobs)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(publishingJobs.id, id));
    return successResponse(c, { cancelled: true });
  });
  routes.post("/jobs/:id/retry", async (c) => {
    if (c.req.header("origin") !== apiEnv.WEB_ORIGIN)
      return errorResponse(
        c,
        403,
        "ORIGIN_NOT_ALLOWED",
        "This request origin is not allowed.",
      );
    const u = c.get("currentUser")!;
    const id = c.req.param("id");
    const [job] = await db
      .select()
      .from(publishingJobs)
      .where(and(eq(publishingJobs.id, id), eq(publishingJobs.userId, u.id)))
      .limit(1);
    if (!job) return errorResponse(c, 404, "JOB_NOT_FOUND", "Job not found.");
    if (job.status !== "failed")
      return errorResponse(
        c,
        409,
        "JOB_NOT_RETRYABLE",
        "Only failed jobs can be manually retried.",
      );
    await db
      .update(publishingJobs)
      .set({
        status: "queued",
        maxAttempts: job.maxAttempts + 5,
        nextRunAt: new Date(),
        lockedAt: null,
        lockedBy: null,
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(publishingJobs.id, id));
    return successResponse(c, { retried: true });
  });
  return routes;
}
