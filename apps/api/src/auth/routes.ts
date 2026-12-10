import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import { apiEnv } from "../env.js";
import {
  errorResponse,
  readValidatedJson,
  successResponse,
  type ApiVariables,
} from "../http.js";
import { InMemoryRateLimiter } from "./rate-limiter.js";
import { sendPasswordResetEmail } from "./email.js";
import {
  createPasswordResetToken,
  createSessionForUser,
  registerUser,
  resetPasswordWithToken,
  revokeRefreshSession,
  rotateRefreshToken,
  verifyCredentials,
} from "./service.js";

const COOKIE_NAME = "nexus_refresh";
const COOKIE_PATH = "/api/v1/auth";
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const REGISTRATION_WINDOW_MS = 60 * 60 * 1000;
const PASSWORD_RESET_WINDOW_MS = 60 * 60 * 1000;
const registerSchema = z.strictObject({
  displayName: z.string().trim().min(2).max(80),
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(128),
});
const forgotPasswordSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
});
const resetPasswordSchema = z.strictObject({
  token: z.string().min(32).max(256),
  password: z.string().min(12).max(128),
});
const loginSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128),
});

type AuthContext = Context<{ Variables: ApiVariables }>;

type AuthRouteOptions = {
  rateLimiter: InMemoryRateLimiter;
  getClientIp: (context: AuthContext) => string;
  sendResetEmail?: (email: string, resetUrl: string) => Promise<void>;
};

function originError(c: AuthContext) {
  if (c.req.header("origin") !== apiEnv.WEB_ORIGIN) {
    return errorResponse(
      c,
      403,
      "ORIGIN_NOT_ALLOWED",
      "This request origin is not allowed.",
    );
  }
  return null;
}

function setRefreshCookie(c: AuthContext, token: string) {
  setCookie(c, COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "Lax",
    path: COOKIE_PATH,
    maxAge: 7 * 24 * 60 * 60,
  });
}

function clearRefreshCookie(c: AuthContext) {
  deleteCookie(c, COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "Lax",
    path: COOKIE_PATH,
  });
}

function rateLimited(c: AuthContext, retryAfter: number) {
  c.header("Retry-After", String(retryAfter));
  return errorResponse(
    c,
    429,
    "RATE_LIMITED",
    "Too many attempts. Try again later.",
  );
}

export function createAuthRoutes(options: AuthRouteOptions) {
  const routes = new Hono<{ Variables: ApiVariables }>();
  routes.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });

  routes.post("/register", async (c) => {
    const rejectedOrigin = originError(c);
    if (rejectedOrigin) return rejectedOrigin;

    const ip = options.getClientIp(c);
    const limit = options.rateLimiter.consume(
      `register:${ip}`,
      5,
      REGISTRATION_WINDOW_MS,
    );
    if (!limit.allowed) return rateLimited(c, limit.retryAfterSeconds);

    const parsed = await readValidatedJson(c, registerSchema);
    if (!parsed.success) return parsed.response;

    const user = await registerUser(parsed.data);
    if (!user) {
      return errorResponse(
        c,
        409,
        "EMAIL_ALREADY_REGISTERED",
        "An account with this email address already exists.",
      );
    }
    return c.json(
      { data: { user }, meta: { requestId: c.get("requestId") } },
      201,
    );
  });

  routes.post("/login", async (c) => {
    const rejectedOrigin = originError(c);
    if (rejectedOrigin) return rejectedOrigin;

    const ip = options.getClientIp(c);
    const key = `login:${ip}`;
    const parsed = await readValidatedJson(c, loginSchema);
    if (!parsed.success) return parsed.response;

    const user = await verifyCredentials(
      parsed.data.email,
      parsed.data.password,
    );
    if (!user) {
      const limit = options.rateLimiter.consume(key, 10, LOGIN_WINDOW_MS);
      if (!limit.allowed) return rateLimited(c, limit.retryAfterSeconds);
      return errorResponse(
        c,
        401,
        "INVALID_CREDENTIALS",
        "Email or password is incorrect.",
      );
    }

    options.rateLimiter.reset(key);
    const credentials = await createSessionForUser(user);
    setRefreshCookie(c, credentials.refreshToken);
    return successResponse(c, {
      user: credentials.user,
      accessToken: credentials.accessToken,
      tokenType: "Bearer",
      expiresAt: credentials.accessExpiresAt,
    });
  });

  routes.post("/forgot-password", async (c) => {
    const rejectedOrigin = originError(c);
    if (rejectedOrigin) return rejectedOrigin;
    const ip = options.getClientIp(c);
    const limit = options.rateLimiter.consume(
      `password-reset:${ip}`,
      5,
      PASSWORD_RESET_WINDOW_MS,
    );
    if (!limit.allowed) return rateLimited(c, limit.retryAfterSeconds);
    const parsed = await readValidatedJson(c, forgotPasswordSchema);
    if (!parsed.success) return parsed.response;
    const emailLimit = options.rateLimiter.consume(
      `password-reset-email:${parsed.data.email}`,
      3,
      PASSWORD_RESET_WINDOW_MS,
    );
    if (!emailLimit.allowed) {
      return successResponse(c, {
        message:
          "If an account exists for that email, a password reset link will be sent.",
      });
    }

    const email = parsed.data.email;
    void (async () => {
      const token = await createPasswordResetToken(email);
      if (!token) return;
      const resetUrl = new URL("/reset-password", apiEnv.WEB_ORIGIN);
      resetUrl.searchParams.set("token", token);
      await (options.sendResetEmail ?? sendPasswordResetEmail)(
        email,
        resetUrl.toString(),
      );
    })().catch((error: unknown) => {
      console.error("Password reset email delivery failed", {
        name: error instanceof Error ? error.name : "unknown",
      });
    });
    return successResponse(c, {
      message:
        "If an account exists for that email, a password reset link will be sent.",
    });
  });

  routes.post("/reset-password", async (c) => {
    const rejectedOrigin = originError(c);
    if (rejectedOrigin) return rejectedOrigin;
    const ip = options.getClientIp(c);
    const limit = options.rateLimiter.consume(
      `reset-password:${ip}`,
      10,
      PASSWORD_RESET_WINDOW_MS,
    );
    if (!limit.allowed) return rateLimited(c, limit.retryAfterSeconds);
    const parsed = await readValidatedJson(c, resetPasswordSchema);
    if (!parsed.success) return parsed.response;
    const reset = await resetPasswordWithToken(
      parsed.data.token,
      parsed.data.password,
    );
    if (!reset)
      return errorResponse(
        c,
        400,
        "INVALID_RESET_TOKEN",
        "This password reset link is invalid or has expired. Request a new one.",
      );
    return successResponse(c, { passwordReset: true });
  });

  routes.post("/refresh", async (c) => {
    const rejectedOrigin = originError(c);
    if (rejectedOrigin) return rejectedOrigin;

    const refreshToken = getCookie(c, COOKIE_NAME);
    if (!refreshToken) {
      clearRefreshCookie(c);
      return errorResponse(
        c,
        401,
        "INVALID_SESSION",
        "Your session is no longer valid.",
      );
    }

    const result = await rotateRefreshToken(refreshToken);
    if (result.kind !== "success") {
      clearRefreshCookie(c);
      return errorResponse(
        c,
        401,
        "INVALID_SESSION",
        "Your session is no longer valid.",
      );
    }

    setRefreshCookie(c, result.credentials.refreshToken);
    return successResponse(c, {
      user: result.credentials.user,
      accessToken: result.credentials.accessToken,
      tokenType: "Bearer",
      expiresAt: result.credentials.accessExpiresAt,
    });
  });

  routes.post("/logout", async (c) => {
    const rejectedOrigin = originError(c);
    if (rejectedOrigin) return rejectedOrigin;

    const refreshToken = getCookie(c, COOKIE_NAME);
    if (refreshToken) await revokeRefreshSession(refreshToken);
    clearRefreshCookie(c);
    return successResponse(c, { loggedOut: true });
  });

  return routes;
}
