import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeDatabase } from "@nexus/db";
import { Hono } from "hono";
import { z } from "zod";
import {
  handleApiError,
  readValidatedJson,
  requestIdMiddleware,
  successResponse,
  type ApiVariables,
} from "./http.js";
import { createApp } from "./server.js";

const inputSchema = z.object({
  name: z.string().min(2),
  count: z.number().int().positive(),
});

function validationApp() {
  const app = new Hono<{ Variables: ApiVariables }>();
  app.use("*", requestIdMiddleware());
  app.post("/validate", async (c) => {
    const result = await readValidatedJson(c, inputSchema);
    if (!result.success) return result.response;
    return successResponse(c, result.data);
  });
  return app;
}

test("request ID middleware adds a UUID header and success envelope", async () => {
  const response = await validationApp().request("/validate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Nexus", count: 2 }),
  });
  const body = (await response.json()) as {
    data: { name: string; count: number };
    meta: { requestId: string };
  };

  assert.equal(response.status, 200);
  assert.match(response.headers.get("x-request-id") ?? "", /^[0-9a-f-]{36}$/i);
  assert.equal(body.data.name, "Nexus");
  assert.equal(body.data.count, 2);
  assert.equal(body.meta.requestId, response.headers.get("x-request-id"));
});

test("Zod validation returns a structured 400 error without echoing input", async () => {
  const response = await validationApp().request("/validate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "x", count: -5, password: "secret-input" }),
  });
  const body = (await response.json()) as {
    error: {
      code: string;
      message: string;
      details: unknown[];
      requestId: string;
    };
  };

  assert.equal(response.status, 400);
  assert.equal(body.error.code, "VALIDATION_ERROR");
  assert.equal(body.error.message, "The request could not be validated.");
  assert.ok(body.error.details.length >= 2);
  assert.equal(body.error.requestId, response.headers.get("x-request-id"));
  assert.doesNotMatch(JSON.stringify(body), /secret-input/);
});

test("malformed JSON returns INVALID_JSON", async () => {
  const response = await validationApp().request("/validate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{invalid-json",
  });
  const body = (await response.json()) as { error: { code: string } };
  assert.equal(response.status, 400);
  assert.equal(body.error.code, "INVALID_JSON");
});

test("unknown API routes use the documented 404 error envelope", async () => {
  const response = await createApp({
    databaseCheck: async () => undefined,
  }).request("/missing");
  const body = (await response.json()) as {
    error: { code: string; requestId: string };
  };
  assert.equal(response.status, 404);
  assert.equal(body.error.code, "NOT_FOUND");
  assert.equal(body.error.requestId, response.headers.get("x-request-id"));
});

test("unexpected server errors return generic 500 responses", async () => {
  const app = new Hono<{ Variables: ApiVariables }>();
  app.use("*", requestIdMiddleware());
  app.onError((error, c) => handleApiError(error, c));
  app.get("/throw", () => {
    throw new Error("sensitive database password");
  });

  const response = await app.request("/throw");
  const body = (await response.json()) as {
    error: { code: string; message: string };
  };
  assert.equal(response.status, 500);
  assert.equal(body.error.code, "INTERNAL_SERVER_ERROR");
  assert.equal(body.error.message, "An unexpected error occurred.");
  assert.doesNotMatch(JSON.stringify(body), /sensitive database password/);
});

test("liveness is independent of database availability", async () => {
  let databaseChecks = 0;
  const app = createApp({
    databaseCheck: async () => {
      databaseChecks += 1;
      throw new Error("database offline");
    },
  });

  const response = await app.request("/health");
  const body = (await response.json()) as { status: string; service: string };
  assert.equal(response.status, 200);
  assert.equal(body.status, "ok");
  assert.equal(body.service, "nexus-api");
  assert.equal(databaseChecks, 0);
});

test("readiness returns 200 only when the database check succeeds", async () => {
  const healthy = createApp({ databaseCheck: async () => undefined });
  const response = await healthy.request("/health/ready");
  const body = (await response.json()) as { status: string; database: string };
  assert.equal(response.status, 200);
  assert.equal(body.status, "ready");
  assert.equal(body.database, "ok");
});

test("readiness returns a generic 503 when the database is unavailable", async () => {
  const unhealthy = createApp({
    databaseCheck: async () => {
      throw new Error("private SQL / credentials");
    },
  });
  const response = await unhealthy.request("/health/ready");
  const body = (await response.json()) as {
    error: { code: string; message: string };
  };
  assert.equal(response.status, 503);
  assert.equal(body.error.code, "DATABASE_UNAVAILABLE");
  assert.doesNotMatch(JSON.stringify(body), /private SQL|credentials/);
});

test("readiness checks the configured PostgreSQL database", async () => {
  const response = await createApp().request("/health/ready");
  const body = (await response.json()) as {
    status?: string;
    database?: string;
  };
  assert.equal(response.status, 200);
  assert.equal(body.status, "ready");
  assert.equal(body.database, "ok");
});

after(async () => {
  await closeDatabase();
});
