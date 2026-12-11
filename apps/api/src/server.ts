import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { getConnInfo } from "@hono/node-server/conninfo";
import { checkDatabaseConnection } from "@nexus/db";
import { apiEnv } from "./env.js";
import { createAuthRoutes } from "./auth/routes.js";
import { InMemoryRateLimiter } from "./auth/rate-limiter.js";
import { createProfileRoutes } from "./profile/routes.js";
import { createConversationRoutes } from "./chat/routes.js";
import { createSocialRoutes } from "./social/routes.js";
import { createContentRoutes } from "./content/routes.js";
import { createPublishingRoutes } from "./publishing/routes.js";
import { createWorkerRoutes } from "./publishing/worker-route.js";
import {
  errorResponse,
  handleApiError,
  requestIdMiddleware,
  type ApiVariables,
} from "./http.js";

type ApiContext = Context<{ Variables: ApiVariables }>;
type AppOptions = {
  databaseCheck?: () => Promise<void>;
  rateLimiter?: InMemoryRateLimiter;
  getClientIp?: (context: ApiContext) => string;
  sendResetEmail?: (email: string, resetUrl: string) => Promise<void>;
};

function resolveClientIp(context: ApiContext): string {
  try {
    return getConnInfo(context).remote.address ?? "unknown";
  } catch {
    return "unknown";
  }
}

export function createApp(options: AppOptions = {}) {
  const databaseCheck = options.databaseCheck ?? checkDatabaseConnection;
  const rateLimiter = options.rateLimiter ?? new InMemoryRateLimiter();
  const getClientIp = options.getClientIp ?? resolveClientIp;
  const app = new Hono<{ Variables: ApiVariables }>();

  app.use("*", requestIdMiddleware());
  app.use("*", logger());
  app.use(
    "*",
    cors({
      origin: apiEnv.WEB_ORIGIN,
      credentials: true,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    }),
  );

  // Liveness: the process is responding; this intentionally does not depend on PostgreSQL.
  app.get("/health", (c) =>
    c.json({
      status: "ok",
      service: "nexus-api",
      timestamp: new Date().toISOString(),
    }),
  );

  // Readiness: the API can serve requests that require the database.
  app.get("/health/ready", async (c) => {
    try {
      await databaseCheck();
      return c.json({
        status: "ready",
        service: "nexus-api",
        database: "ok",
        timestamp: new Date().toISOString(),
      });
    } catch {
      return errorResponse(
        c,
        503,
        "DATABASE_UNAVAILABLE",
        "The database is currently unavailable.",
      );
    }
  });

  const versionedApi = new Hono<{ Variables: ApiVariables }>();
  versionedApi.route(
    "/auth",
    createAuthRoutes({
      rateLimiter,
      getClientIp,
      sendResetEmail: options.sendResetEmail,
    }),
  );
  versionedApi.route("/users", createProfileRoutes());
  versionedApi.route("/conversations", createConversationRoutes());
  versionedApi.route("/social", createSocialRoutes());
  versionedApi.route("/content", createContentRoutes());
  versionedApi.route("/publishing", createPublishingRoutes());

  // Vercel reserves /api/* for files in the api directory (Socket.IO).
  // Keep /api/v1 for local development and route it to /v1 in production.
  app.route("/api/v1", versionedApi);
  app.route("/v1", versionedApi);
  app.route(
    "/internal",
    createWorkerRoutes({ secret: process.env.WORKER_SECRET }),
  );

  app.notFound((c) => errorResponse(c, 404, "NOT_FOUND", "Not found."));
  app.onError((error, c) => handleApiError(error, c));

  return app;
}

export const app = createApp();

export default app;
