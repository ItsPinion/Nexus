import type { MiddlewareHandler } from "hono";
import type { Socket } from "socket.io";
import { errorResponse, type ApiVariables } from "../http.js";
import { authenticateAccessToken } from "./service.js";

export const requireAuth: MiddlewareHandler<{
  Variables: ApiVariables;
}> = async (c, next) => {
  const authorization = c.req.header("authorization") ?? "";
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);
  if (!match) {
    return errorResponse(
      c,
      401,
      "UNAUTHENTICATED",
      "Authentication is required.",
    );
  }

  const identity = await authenticateAccessToken(match[1]!);
  if (!identity) {
    return errorResponse(
      c,
      401,
      "UNAUTHENTICATED",
      "Authentication is required.",
    );
  }

  c.set("currentUser", identity.user);
  c.set("sessionFamilyId", identity.sessionFamilyId);
  await next();
};

export function socketAuthMiddleware(
  socket: Socket,
  next: (error?: Error) => void,
): void {
  const token = socket.handshake.auth?.accessToken;
  if (typeof token !== "string" || token.length === 0) {
    next(new Error("UNAUTHENTICATED"));
    return;
  }

  void authenticateAccessToken(token)
    .then((identity) => {
      if (!identity) {
        next(new Error("UNAUTHENTICATED"));
        return;
      }
      socket.data.user = identity.user;
      socket.data.sessionFamilyId = identity.sessionFamilyId;
      next();
    })
    .catch(() => next(new Error("UNAUTHENTICATED")));
}
