import { Hono } from "hono";
import { apiEnv } from "../env.js";
import { z } from "zod";
import {
  errorResponse,
  readValidatedJson,
  successResponse,
  type ApiVariables,
} from "../http.js";
import { requireAuth, type RequireAuthMiddleware } from "../auth/middleware.js";
import { db, users } from "@nexus/db";
import { and, asc, eq, ilike, ne } from "drizzle-orm";

const profileUpdateSchema = z.strictObject({
  displayName: z.string().trim().min(2).max(80),
});

export function createProfileRoutes(
  authMiddleware: RequireAuthMiddleware = requireAuth,
) {
  const routes = new Hono<{ Variables: ApiVariables }>();
  routes.use("*", authMiddleware);

  routes.get("/me", (c) => {
    const user = c.get("currentUser");
    if (!user)
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "Authentication is required.",
      );
    return successResponse(c, { user });
  });

  routes.get("/directory", async (c) => {
    const currentUser = c.get("currentUser");
    if (!currentUser) {
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "Authentication is required.",
      );
    }

    const parsedQuery = z
      .string()
      .trim()
      .min(2)
      .max(80)
      .safeParse(c.req.query("q"));
    if (!parsedQuery.success) {
      return errorResponse(
        c,
        400,
        "VALIDATION_ERROR",
        "Enter at least two characters to search for a person.",
      );
    }

    // Search by display name only. Never expose email addresses or account
    // metadata through the participant picker.
    const escapedQuery = parsedQuery.data.replace(/[%_]/g, "\\$&");
    const matches = await db
      .select({ id: users.id, displayName: users.displayName })
      .from(users)
      .where(
        and(
          ne(users.id, currentUser.id),
          ilike(users.displayName, "%" + escapedQuery + "%"),
        ),
      )
      .orderBy(asc(users.displayName))
      .limit(20);

    return successResponse(c, { users: matches });
  });

  routes.patch("/me", async (c) => {
    if (c.req.header("origin") !== apiEnv.WEB_ORIGIN) {
      return errorResponse(
        c,
        403,
        "ORIGIN_NOT_ALLOWED",
        "This request origin is not allowed.",
      );
    }
    const parsed = await readValidatedJson(c, profileUpdateSchema);
    if (!parsed.success) return parsed.response;

    const currentUser = c.get("currentUser");
    if (!currentUser) {
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "Authentication is required.",
      );
    }

    const [updated] = await db
      .update(users)
      .set({ displayName: parsed.data.displayName, updatedAt: new Date() })
      .where(eq(users.id, currentUser.id))
      .returning({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
      });
    if (!updated) {
      return errorResponse(
        c,
        404,
        "USER_NOT_FOUND",
        "The account could not be found.",
      );
    }
    return successResponse(c, { user: updated });
  });

  return routes;
}
