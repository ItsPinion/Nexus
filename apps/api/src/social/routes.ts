import { Hono } from "hono";
import { and, eq, isNull } from "drizzle-orm";
import { db, socialAccounts } from "@nexus/db";
import { requireAuth, type RequireAuthMiddleware } from "../auth/middleware.js";
import { errorResponse, successResponse, type ApiVariables } from "../http.js";
import { mockProvider } from "./provider.js";
import { apiEnv } from "../env.js";
import { z } from "zod";
import { readValidatedJson } from "../http.js";

const connectSchema = z.strictObject({
  externalId: z.string().min(1).max(100),
});
export function createSocialRoutes(
  authMiddleware: RequireAuthMiddleware = requireAuth,
) {
  const routes = new Hono<{ Variables: ApiVariables }>();
  routes.use("*", authMiddleware);
  routes.get("/providers", (c) =>
    successResponse(c, {
      provider: "mock",
      identities: mockProvider.listDemoIdentities(),
      capabilities: mockProvider.capabilities(),
    }),
  );
  routes.get("/accounts", async (c) => {
    const user = c.get("currentUser")!;
    const accounts = await db
      .select({
        id: socialAccounts.id,
        provider: socialAccounts.provider,
        externalId: socialAccounts.externalId,
        displayName: socialAccounts.displayName,
        username: socialAccounts.username,
        scopes: socialAccounts.scopes,
        connectedAt: socialAccounts.connectedAt,
        lastSyncedAt: socialAccounts.lastSyncedAt,
      })
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, user.id),
          isNull(socialAccounts.disconnectedAt),
        ),
      );
    return successResponse(c, { accounts });
  });
  routes.post("/connect", async (c) => {
    if (c.req.header("origin") !== apiEnv.WEB_ORIGIN)
      return errorResponse(
        c,
        403,
        "ORIGIN_NOT_ALLOWED",
        "This request origin is not allowed.",
      );
    const parsed = await readValidatedJson(c, connectSchema);
    if (!parsed.success) return parsed.response;
    const identity = mockProvider
      .listDemoIdentities()
      .find((i) => i.externalId === parsed.data.externalId);
    if (!identity)
      return errorResponse(
        c,
        404,
        "PROVIDER_ACCOUNT_NOT_FOUND",
        "That mock account is unavailable.",
      );
    const user = c.get("currentUser")!;
    const [existing] = await db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, user.id),
          eq(socialAccounts.provider, "mock"),
          eq(socialAccounts.externalId, identity.externalId),
        ),
      )
      .limit(1);
    if (existing && !existing.disconnectedAt)
      return errorResponse(
        c,
        409,
        "ACCOUNT_ALREADY_CONNECTED",
        "This account is already connected.",
      );
    if (existing) {
      await db
        .update(socialAccounts)
        .set({
          displayName: identity.displayName,
          username: identity.username,
          scopes: identity.scopes,
          disconnectedAt: null,
          connectedAt: new Date(),
        })
        .where(eq(socialAccounts.id, existing.id));
    } else {
      await db.insert(socialAccounts).values({
        userId: user.id,
        provider: "mock",
        externalId: identity.externalId,
        displayName: identity.displayName,
        username: identity.username,
        scopes: identity.scopes,
        metadata: { platform: identity.platform },
      });
    }
    return successResponse(c, { connected: true, account: identity });
  });
  routes.delete("/accounts/:id", async (c) => {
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
      .select({ id: socialAccounts.id })
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.id, id),
          eq(socialAccounts.userId, user.id),
          isNull(socialAccounts.disconnectedAt),
        ),
      )
      .limit(1);
    if (!record)
      return errorResponse(
        c,
        404,
        "ACCOUNT_NOT_FOUND",
        "Connected account not found.",
      );
    await db
      .update(socialAccounts)
      .set({ disconnectedAt: new Date() })
      .where(eq(socialAccounts.id, record.id));
    return successResponse(c, { disconnected: true });
  });
  routes.get("/accounts/:id/metrics", async (c) => {
    const user = c.get("currentUser")!;
    const id = c.req.param("id");
    const [record] = await db
      .select({ id: socialAccounts.id, externalId: socialAccounts.externalId })
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.id, id),
          eq(socialAccounts.userId, user.id),
          isNull(socialAccounts.disconnectedAt),
        ),
      )
      .limit(1);
    if (!record)
      return errorResponse(
        c,
        404,
        "ACCOUNT_NOT_FOUND",
        "Connected account not found.",
      );
    const metrics = mockProvider.getMetrics(record.externalId);
    await db
      .update(socialAccounts)
      .set({ lastSyncedAt: new Date() })
      .where(eq(socialAccounts.id, record.id));
    return successResponse(c, {
      metrics,
      source: "deterministic-mock",
      fetchedAt: new Date().toISOString(),
    });
  });
  return routes;
}
