import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { checkDatabaseConnection } from "@nexus/db";
import { apiEnv } from "./env.js";
import {
  errorResponse,
  handleApiError,
  requestIdMiddleware,
  type ApiVariables,
} from "./http.js";

type AppOptions = { databaseCheck?: () => Promise<void> };

export function createApp(options: AppOptions = {}) {
  const databaseCheck = options.databaseCheck ?? checkDatabaseConnection;
  const app = new Hono<{ Variables: ApiVariables }>();

  app.use("*", requestIdMiddleware());
  app.use("*", logger());
  app.use("*", cors({ origin: apiEnv.WEB_ORIGIN, credentials: true }));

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

  app.notFound((c) => errorResponse(c, 404, "NOT_FOUND", "Not found."));
  app.onError((error, c) => handleApiError(error, c));

  return app;
}

export const app = createApp();
