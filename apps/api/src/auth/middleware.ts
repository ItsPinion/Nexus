import { createClerkClient, verifyToken } from "@clerk/backend";
import type { MiddlewareHandler } from "hono";
import type { Socket } from "socket.io";
import { eq } from "drizzle-orm";
import { db, users } from "@nexus/db";
import { apiEnv } from "../env.js";
import { errorResponse, type ApiVariables } from "../http.js";
import {
  syncClerkUser,
  type ClerkUserRecord,
  type PublicUser,
} from "./service.js";

export type AuthenticatedIdentity = {
  user: PublicUser;
  clerkUserId: string;
  clerkSessionId: string;
};

export type AuthenticateToken = (
  token: string,
) => Promise<AuthenticatedIdentity | null>;

let clerkClient: ReturnType<typeof createClerkClient> | undefined;

function getClerkClient() {
  if (!apiEnv.CLERK_SECRET_KEY) {
    throw new Error("Clerk is not configured.");
  }
  clerkClient ??= createClerkClient({
    secretKey: apiEnv.CLERK_SECRET_KEY,
    publishableKey: apiEnv.CLERK_PUBLISHABLE_KEY,
    telemetry: { disabled: true },
  });
  return clerkClient;
}

export async function authenticateClerkToken(
  token: string,
): Promise<AuthenticatedIdentity | null> {
  if (!apiEnv.CLERK_SECRET_KEY || !token || token.length > 16_384) return null;

  let claims;
  try {
    claims = await verifyToken(token, {
      secretKey: apiEnv.CLERK_SECRET_KEY,
      authorizedParties: [apiEnv.WEB_ORIGIN],
    });
  } catch {
    return null;
  }

  if (
    typeof claims.sub !== "string" ||
    typeof claims.sid !== "string" ||
    !claims.sub ||
    !claims.sid
  ) {
    return null;
  }

  const [linkedUser] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    })
    .from(users)
    .where(eq(users.clerkUserId, claims.sub))
    .limit(1);

  const user = linkedUser
    ? linkedUser
    : await syncClerkUser(
        (await getClerkClient().users.getUser(
          claims.sub,
        )) as unknown as ClerkUserRecord,
      );
  return {
    user,
    clerkUserId: claims.sub,
    clerkSessionId: claims.sid,
  };
}

export type RequireAuthMiddleware = MiddlewareHandler<{
  Variables: ApiVariables;
}>;

export function createRequireAuth(
  authenticate: AuthenticateToken = authenticateClerkToken,
): RequireAuthMiddleware {
  return async (c, next) => {
    if (authenticate === authenticateClerkToken && !apiEnv.CLERK_SECRET_KEY) {
      return errorResponse(
        c,
        503,
        "AUTH_PROVIDER_NOT_CONFIGURED",
        "Authentication is not configured on this deployment.",
      );
    }

    const authorization = c.req.header("authorization") ?? "";
    const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);
    if (!match) {
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "A valid Clerk session is required.",
      );
    }

    let identity: AuthenticatedIdentity | null;
    try {
      identity = await authenticate(match[1]!);
    } catch {
      return errorResponse(
        c,
        503,
        "AUTH_PROVIDER_UNAVAILABLE",
        "Authentication could not be verified right now.",
      );
    }
    if (!identity) {
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "A valid Clerk session is required.",
      );
    }

    c.set("currentUser", identity.user);
    c.set("clerkUserId", identity.clerkUserId);
    c.set("clerkSessionId", identity.clerkSessionId);
    await next();
  };
}

export const requireAuth = createRequireAuth();

export function createSocketAuthMiddleware(
  authenticate: AuthenticateToken = authenticateClerkToken,
) {
  return (socket: Socket, next: (error?: Error) => void): void => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || token.length === 0) {
      next(new Error("UNAUTHENTICATED"));
      return;
    }

    void authenticate(token)
      .then((identity) => {
        if (!identity) {
          next(new Error("UNAUTHENTICATED"));
          return;
        }
        socket.data.user = identity.user;
        socket.data.clerkUserId = identity.clerkUserId;
        socket.data.clerkSessionId = identity.clerkSessionId;
        socket.data.clerkToken = token;
        socket.data.authenticateClerkToken = authenticate;
        next();
      })
      .catch(() => next(new Error("UNAUTHENTICATED")));
  };
}

export const socketAuthMiddleware = createSocketAuthMiddleware();
