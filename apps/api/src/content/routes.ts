import { Hono } from "hono";
import { and, eq, isNull } from "drizzle-orm";
import { db, posts, socialAccounts } from "@nexus/db";
import { z } from "zod";
import { requireAuth, type RequireAuthMiddleware } from "../auth/middleware.js";
import { apiEnv } from "../env.js";
import {
  errorResponse,
  readValidatedJson,
  successResponse,
  type ApiVariables,
} from "../http.js";
const payloadSchema = z.strictObject({
  title: z.string().trim().max(200).default(""),
  body: z.string().trim().min(1).max(5000),
  imageUrl: z
    .string()
    .trim()
    .url()
    .max(2048)
    .refine((v) => /^https?:\/\//i.test(v), "Image URL must use HTTP or HTTPS")
    .nullable()
    .default(null),
  targets: z.array(z.string().uuid()).max(10).default([]),
  plannedAt: z.string().datetime({ offset: true }).nullable().default(null),
  timezone: z.string().min(1).max(100).default("UTC"),
});
function validTimezone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
function statusFor(plannedAt: string | null) {
  return plannedAt ? ("planned" as const) : ("draft" as const);
}
export function createContentRoutes(
  authMiddleware: RequireAuthMiddleware = requireAuth,
) {
  const routes = new Hono<{ Variables: ApiVariables }>();
  routes.use("*", authMiddleware);
  routes.get("/", async (c) => {
    const user = c.get("currentUser")!;
    const records = await db
      .select()
      .from(posts)
      .where(eq(posts.userId, user.id))
      .orderBy(posts.updatedAt);
    return successResponse(c, { posts: records });
  });
  routes.get("/:id", async (c) => {
    const user = c.get("currentUser")!;
    const [record] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, c.req.param("id")), eq(posts.userId, user.id)))
      .limit(1);
    if (!record)
      return errorResponse(c, 404, "POST_NOT_FOUND", "Draft not found.");
    return successResponse(c, { post: record });
  });
  async function validatePayload(c: any, userId: string) {
    const parsed = await readValidatedJson(c, payloadSchema);
    if (!parsed.success) return { response: parsed.response };
    if (!validTimezone(parsed.data.timezone))
      return {
        response: errorResponse(
          c,
          400,
          "INVALID_TIMEZONE",
          "Choose a valid timezone.",
        ),
      };
    if (
      parsed.data.plannedAt &&
      new Date(parsed.data.plannedAt).getTime() <= Date.now()
    )
      return {
        response: errorResponse(
          c,
          400,
          "PLANNED_TIME_IN_PAST",
          "Planner dates must be in the future.",
        ),
      };
    if (parsed.data.targets.length) {
      const accounts = await db
        .select({ id: socialAccounts.id })
        .from(socialAccounts)
        .where(
          and(
            eq(socialAccounts.userId, userId),
            isNull(socialAccounts.disconnectedAt),
          ),
        );
      const allowed = new Set(accounts.map((a) => a.id));
      if (!parsed.data.targets.every((id) => allowed.has(id)))
        return {
          response: errorResponse(
            c,
            403,
            "TARGET_NOT_AVAILABLE",
            "One or more target accounts are unavailable.",
          ),
        };
    }
    return { data: parsed.data };
  }
  routes.post("/", async (c) => {
    if (c.req.header("origin") !== apiEnv.WEB_ORIGIN)
      return errorResponse(
        c,
        403,
        "ORIGIN_NOT_ALLOWED",
        "This request origin is not allowed.",
      );
    const user = c.get("currentUser")!;
    const v = await validatePayload(c, user.id);
    if ("response" in v) return v.response;
    const d = v.data;
    const [created] = await db
      .insert(posts)
      .values({
        userId: user.id,
        title: d.title,
        body: d.body,
        imageUrl: d.imageUrl,
        targets: d.targets,
        plannedAt: d.plannedAt ? new Date(d.plannedAt) : null,
        timezone: d.timezone,
        status: statusFor(d.plannedAt),
      })
      .returning();
    return successResponse(c, { post: created });
  });
  routes.patch("/:id", async (c) => {
    if (c.req.header("origin") !== apiEnv.WEB_ORIGIN)
      return errorResponse(
        c,
        403,
        "ORIGIN_NOT_ALLOWED",
        "This request origin is not allowed.",
      );
    const user = c.get("currentUser")!;
    const id = c.req.param("id");
    const [record] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.id, id), eq(posts.userId, user.id)))
      .limit(1);
    if (!record)
      return errorResponse(c, 404, "POST_NOT_FOUND", "Draft not found.");
    const v = await validatePayload(c, user.id);
    if ("response" in v) return v.response;
    const d = v.data;
    const [updated] = await db
      .update(posts)
      .set({
        title: d.title,
        body: d.body,
        imageUrl: d.imageUrl,
        targets: d.targets,
        plannedAt: d.plannedAt ? new Date(d.plannedAt) : null,
        timezone: d.timezone,
        status: statusFor(d.plannedAt),
        updatedAt: new Date(),
      })
      .where(eq(posts.id, id))
      .returning();
    return successResponse(c, { post: updated });
  });
  routes.delete("/:id", async (c) => {
    if (c.req.header("origin") !== apiEnv.WEB_ORIGIN)
      return errorResponse(
        c,
        403,
        "ORIGIN_NOT_ALLOWED",
        "This request origin is not allowed.",
      );
    const user = c.get("currentUser")!;
    const [deleted] = await db
      .delete(posts)
      .where(and(eq(posts.id, c.req.param("id")), eq(posts.userId, user.id)))
      .returning({ id: posts.id });
    if (!deleted)
      return errorResponse(c, 404, "POST_NOT_FOUND", "Draft not found.");
    return successResponse(c, { deleted: true });
  });
  return routes;
}
