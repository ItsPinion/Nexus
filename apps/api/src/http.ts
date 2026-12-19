import type { Context, MiddlewareHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { randomUUID } from "node:crypto";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import type { PublicUser } from "./auth/service.js";

export type ApiVariables = {
  requestId: string;
  currentUser: PublicUser | undefined;
  clerkUserId: string | undefined;
  clerkSessionId: string | undefined;
};
export type ApiContext = Context<{ Variables: ApiVariables }>;

export function requestIdMiddleware(): MiddlewareHandler<{
  Variables: ApiVariables;
}> {
  return async (c, next) => {
    const requestId = randomUUID();
    c.set("requestId", requestId);
    c.header("x-request-id", requestId);
    await next();
  };
}

export function successResponse<T>(c: ApiContext, data: T) {
  return c.json({ data, meta: { requestId: c.get("requestId") } });
}

export function errorResponse(
  c: ApiContext,
  status: ContentfulStatusCode,
  code: string,
  message: string,
  details: unknown[] = [],
) {
  return c.json(
    { error: { code, message, details, requestId: c.get("requestId") } },
    status,
  );
}

export type ValidatedJson<T> =
  { success: true; data: T } | { success: false; response: Response };

export async function readValidatedJson<TSchema extends z.ZodType>(
  c: ApiContext,
  schema: TSchema,
): Promise<ValidatedJson<z.infer<TSchema>>> {
  let body: unknown;

  try {
    body = await c.req.json();
  } catch {
    return {
      success: false,
      response: errorResponse(
        c,
        400,
        "INVALID_JSON",
        "Request body must be valid JSON.",
      ),
    };
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      path: issue.path.map(String).join("."),
      message: issue.message,
    }));
    return {
      success: false,
      response: errorResponse(
        c,
        400,
        "VALIDATION_ERROR",
        "The request could not be validated.",
        details,
      ),
    };
  }

  return { success: true, data: result.data };
}

export function handleApiError(error: Error, c: ApiContext) {
  if (error instanceof HTTPException) {
    const status = error.status as ContentfulStatusCode;
    const message =
      error.status >= 500
        ? "The request could not be completed."
        : error.message;
    return errorResponse(c, status, "HTTP_ERROR", message);
  }

  // Never return exception messages, stack traces, SQL or configuration details to clients.
  console.error("Unhandled API error", {
    requestId: c.get("requestId"),
    name: error.name,
  });
  return errorResponse(
    c,
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected error occurred.",
  );
}
