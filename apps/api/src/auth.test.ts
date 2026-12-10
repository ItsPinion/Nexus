import assert from "node:assert/strict";
import { after, test } from "node:test";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Server as SocketServer } from "socket.io";
import { io as socketClient } from "socket.io-client";
import { eq } from "drizzle-orm";
import {
  closeDatabase,
  db,
  passwordResetTokens,
  sessions,
  users,
} from "@nexus/db";
import { createApp } from "./server.js";
import { socketAuthMiddleware } from "./auth/middleware.js";
import { hashOpaqueToken } from "./auth/crypto.js";
import { InMemoryRateLimiter } from "./auth/rate-limiter.js";
import type { PublicUser } from "./auth/service.js";

const ORIGIN = "http://localhost:5173";
const createdEmails: string[] = [];
const defaultHeaders = {
  origin: ORIGIN,
  "content-type": "application/json",
};

function makeApp(ip = "192.0.2.10") {
  return createApp({
    rateLimiter: new InMemoryRateLimiter(),
    getClientIp: () => ip,
  });
}

async function register(app: ReturnType<typeof makeApp>, email?: string) {
  const normalizedEmail = email ?? `phase3-${randomUUID()}@example.test`;
  createdEmails.push(normalizedEmail.toLowerCase());
  const response = await app.request("/api/v1/auth/register", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({
      displayName: "Nexus Tester",
      email: normalizedEmail,
      password: "correct horse battery staple",
    }),
  });
  return { response, email: normalizedEmail.toLowerCase() };
}

function readRefreshCookie(response: Response): string {
  const header = response.headers.get("set-cookie") ?? "";
  const match = /nexus_refresh=([^;]*)/.exec(header);
  assert.ok(match?.[1], "response must issue a refresh cookie");
  return match[1];
}

async function login(app: ReturnType<typeof makeApp>, email: string) {
  return app.request("/api/v1/auth/login", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({
      email,
      password: "correct horse battery staple",
    }),
  });
}

async function json<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

test("registration validates input, normalizes email, and never accepts a public admin role", async () => {
  const app = makeApp();
  const email = `  Phase3-${randomUUID()}@Example.Test  `;
  const response = await app.request("/api/v1/auth/register", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({
      displayName: "Nexus Tester",
      email,
      password: "correct horse battery staple",
      role: "admin",
    }),
  });
  assert.equal(response.status, 400);

  const shortPassword = await app.request("/api/v1/auth/register", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({
      displayName: "Nexus Tester",
      email: `short-${randomUUID()}@example.test`,
      password: "12345678901",
    }),
  });
  assert.equal(shortPassword.status, 400);

  const longPassword = await app.request("/api/v1/auth/register", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({
      displayName: "Nexus Tester",
      email: `long-${randomUUID()}@example.test`,
      password: "x".repeat(129),
    }),
  });
  assert.equal(longPassword.status, 400);

  const valid = await register(app);
  assert.equal(valid.response.status, 201);
  const body = await json<{ data: { user: PublicUser } }>(valid.response);
  assert.equal(body.data.user.email, valid.email);
  assert.equal(body.data.user.role, "user");
  assert.equal("passwordHash" in body.data.user, false);

  const [stored] = await db
    .select()
    .from(users)
    .where(eq(users.email, valid.email));
  assert.ok(stored?.passwordHash.startsWith("$argon2id$"));
  assert.notEqual(stored?.passwordHash, "correct horse battery staple");

  const duplicate = await register(app, valid.email);
  assert.equal(duplicate.response.status, 409);
  assert.equal(
    (await json<{ error: { code: string } }>(duplicate.response)).error.code,
    "EMAIL_ALREADY_REGISTERED",
  );
});

test("invalid credentials use one generic error and a valid login creates a short-lived bearer session", async () => {
  const app = makeApp();
  const { email } = await register(app);
  const unknown = await app.request("/api/v1/auth/login", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({
      email: "missing@example.test",
      password: "incorrect",
    }),
  });
  const wrongPassword = await app.request("/api/v1/auth/login", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({ email, password: "wrong-password" }),
  });
  assert.equal(unknown.status, 401);
  assert.equal(wrongPassword.status, 401);
  const unknownError = (
    await json<{ error: { code: string; message: string } }>(unknown)
  ).error;
  const passwordError = (
    await json<{ error: { code: string; message: string } }>(wrongPassword)
  ).error;
  assert.equal(unknownError.code, passwordError.code);
  assert.equal(unknownError.message, passwordError.message);

  const response = await login(app, email);
  assert.equal(response.status, 200);
  const body = await json<{
    data: {
      user: PublicUser;
      accessToken: string;
      tokenType: string;
      expiresAt: string;
    };
  }>(response);
  assert.equal(body.data.user.email, email);
  assert.equal(body.data.tokenType, "Bearer");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(body.data.accessToken.length >= 40);
  assert.ok(Date.parse(body.data.expiresAt) > Date.now());
  const cookie = readRefreshCookie(response);
  assert.match(response.headers.get("set-cookie") ?? "", /HttpOnly/i);
  assert.match(response.headers.get("set-cookie") ?? "", /SameSite=Lax/i);
  assert.match(
    response.headers.get("set-cookie") ?? "",
    /Path=\/api\/v1\/auth/i,
  );
  assert.ok(cookie.length >= 40);
  assert.doesNotMatch(JSON.stringify(body), /refreshToken|passwordHash/);
});

test("authenticated profile is self-scoped and only displayName is editable", async () => {
  const app = makeApp();
  const first = await register(app);
  const second = await register(app);
  const firstLogin = await login(app, first.email);
  const firstData = await json<{
    data: { accessToken: string; user: PublicUser };
  }>(firstLogin);
  const token = firstData.data.accessToken;

  const anonymous = await app.request("/api/v1/users/me");
  assert.equal(anonymous.status, 401);

  const profile = await app.request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(profile.status, 200);
  const profileBody = await json<{ data: { user: PublicUser } }>(profile);
  assert.equal(profileBody.data.user.id, firstData.data.user.id);
  assert.equal(profileBody.data.user.email, first.email);
  assert.notEqual(profileBody.data.user.email, second.email);

  const updated = await app.request("/api/v1/users/me", {
    method: "PATCH",
    headers: { ...defaultHeaders, authorization: `Bearer ${token}` },
    body: JSON.stringify({ displayName: "Updated Display Name" }),
  });
  assert.equal(updated.status, 200);
  assert.equal(
    (await json<{ data: { user: PublicUser } }>(updated)).data.user.displayName,
    "Updated Display Name",
  );

  const badOriginUpdate = await app.request("/api/v1/users/me", {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      origin: "https://attacker.example",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ displayName: "Cross-site Update" }),
  });
  assert.equal(badOriginUpdate.status, 403);

  const escalation = await app.request("/api/v1/users/me", {
    method: "PATCH",
    headers: { ...defaultHeaders, authorization: `Bearer ${token}` },
    body: JSON.stringify({
      displayName: "Attacker",
      role: "admin",
      email: second.email,
    }),
  });
  assert.equal(escalation.status, 400);
  const invalidToken = await app.request("/api/v1/users/me", {
    headers: { authorization: "Bearer not-a-valid-token" },
  });
  assert.equal(invalidToken.status, 401);
});

test("refresh rotation invalidates the old access token and replay revokes the entire token family", async () => {
  const app = makeApp();
  const { email } = await register(app);
  const loggedIn = await login(app, email);
  const firstBody = await json<{ data: { accessToken: string } }>(loggedIn);
  const oldRefresh = readRefreshCookie(loggedIn);

  const refreshed = await app.request("/api/v1/auth/refresh", {
    method: "POST",
    headers: { origin: ORIGIN, cookie: `nexus_refresh=${oldRefresh}` },
  });
  assert.equal(refreshed.status, 200);
  const nextBody = await json<{ data: { accessToken: string } }>(refreshed);
  const newRefresh = readRefreshCookie(refreshed);
  assert.notEqual(newRefresh, oldRefresh);

  const oldAccess = await app.request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${firstBody.data.accessToken}` },
  });
  assert.equal(oldAccess.status, 401);
  const newAccess = await app.request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${nextBody.data.accessToken}` },
  });
  assert.equal(newAccess.status, 200);

  const replay = await app.request("/api/v1/auth/refresh", {
    method: "POST",
    headers: { origin: ORIGIN, cookie: `nexus_refresh=${oldRefresh}` },
  });
  assert.equal(replay.status, 401);

  const familyAccess = await app.request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${nextBody.data.accessToken}` },
  });
  assert.equal(familyAccess.status, 401);
  const familyRefresh = await app.request("/api/v1/auth/refresh", {
    method: "POST",
    headers: { origin: ORIGIN, cookie: `nexus_refresh=${newRefresh}` },
  });
  assert.equal(familyRefresh.status, 401);
});

test("expired access tokens are rejected while a valid refresh can issue a new token", async () => {
  const app = makeApp();
  const { email } = await register(app);
  const loggedIn = await login(app, email);
  const body = await json<{ data: { accessToken: string } }>(loggedIn);
  const refreshCookie = readRefreshCookie(loggedIn);

  await db
    .update(sessions)
    .set({ accessExpiresAt: new Date(Date.now() - 1_000) })
    .where(eq(sessions.refreshTokenHash, hashOpaqueToken(refreshCookie)));

  const expiredAccess = await app.request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${body.data.accessToken}` },
  });
  assert.equal(expiredAccess.status, 401);

  const refreshed = await app.request("/api/v1/auth/refresh", {
    method: "POST",
    headers: { origin: ORIGIN, cookie: `nexus_refresh=${refreshCookie}` },
  });
  assert.equal(refreshed.status, 200);
});

test("expired refresh tokens revoke their session family", async () => {
  const app = makeApp();
  const { email } = await register(app);
  const loggedIn = await login(app, email);
  const body = await json<{ data: { accessToken: string } }>(loggedIn);
  const refreshCookie = readRefreshCookie(loggedIn);

  await db
    .update(sessions)
    .set({ refreshExpiresAt: new Date(Date.now() - 1_000) })
    .where(eq(sessions.refreshTokenHash, hashOpaqueToken(refreshCookie)));

  const expiredRefresh = await app.request("/api/v1/auth/refresh", {
    method: "POST",
    headers: { origin: ORIGIN, cookie: `nexus_refresh=${refreshCookie}` },
  });
  assert.equal(expiredRefresh.status, 401);
  const access = await app.request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${body.data.accessToken}` },
  });
  assert.equal(access.status, 401);
});

test("logout revokes the current family and expires the refresh cookie", async () => {
  const app = makeApp();
  const { email } = await register(app);
  const loggedIn = await login(app, email);
  const body = await json<{ data: { accessToken: string } }>(loggedIn);
  const refreshCookie = readRefreshCookie(loggedIn);

  const logout = await app.request("/api/v1/auth/logout", {
    method: "POST",
    headers: { origin: ORIGIN, cookie: `nexus_refresh=${refreshCookie}` },
  });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie") ?? "", /Max-Age=0/i);
  assert.deepEqual(
    (await json<{ data: { loggedOut: boolean } }>(logout)).data,
    { loggedOut: true },
  );

  const access = await app.request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${body.data.accessToken}` },
  });
  assert.equal(access.status, 401);
});

test("password reset is enumeration-safe, single-use, expires old sessions, and updates credentials", async () => {
  let deliveredUrl = "";
  let resolveDelivery!: () => void;
  const delivered = new Promise<void>((resolve) => {
    resolveDelivery = resolve;
  });
  const app = createApp({
    rateLimiter: new InMemoryRateLimiter(),
    getClientIp: () => "203.0.113.45",
    sendResetEmail: async (_email, url) => {
      deliveredUrl = url;
      resolveDelivery();
    },
  });
  const { email } = await register(app);
  const loggedIn = await login(app, email);
  const oldAccess = (await json<{ data: { accessToken: string } }>(loggedIn))
    .data.accessToken;

  const requestReset = (address: string) =>
    app.request("/api/v1/auth/forgot-password", {
      method: "POST",
      headers: defaultHeaders,
      body: JSON.stringify({ email: address }),
    });
  const known = await requestReset(email);
  const unknown = await requestReset("not-registered@example.test");
  assert.equal(known.status, 200);
  assert.equal(unknown.status, 200);
  assert.deepEqual(
    (await json<{ data: unknown }>(known)).data,
    (await json<{ data: unknown }>(unknown)).data,
  );
  await delivered;
  assert.ok(
    deliveredUrl.startsWith("http://localhost:5173/reset-password?token="),
  );
  const token = new URL(deliveredUrl).searchParams.get("token");
  assert.ok(token);
  const [storedToken] = await db.select().from(passwordResetTokens);
  assert.ok(storedToken?.tokenHash);
  assert.notEqual(storedToken?.tokenHash, token);

  const changed = await app.request("/api/v1/auth/reset-password", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({
      token,
      password: "a much stronger replacement passphrase",
    }),
  });
  assert.equal(changed.status, 200);
  const replay = await app.request("/api/v1/auth/reset-password", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({ token, password: "another replacement passphrase" }),
  });
  assert.equal(replay.status, 400);

  const oldSession = await app.request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${oldAccess}` },
  });
  assert.equal(oldSession.status, 401);
  assert.equal((await login(app, email)).status, 401);
  const newLogin = await app.request("/api/v1/auth/login", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({
      email,
      password: "a much stronger replacement passphrase",
    }),
  });
  assert.equal(newLogin.status, 200);
});

test("cookie-backed authentication routes reject untrusted and missing origins", async () => {
  const app = makeApp();
  const badOrigin = await app.request("/api/v1/auth/register", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://attacker.example",
    },
    body: JSON.stringify({
      displayName: "Nexus Tester",
      email: `origin-${randomUUID()}@example.test`,
      password: "correct horse battery staple",
    }),
  });
  assert.equal(badOrigin.status, 403);

  const missingOrigin = await app.request("/api/v1/auth/logout", {
    method: "POST",
  });
  assert.equal(missingOrigin.status, 403);
});

test("registration and failed-login rate limits return 429 and Retry-After", async () => {
  const registrationApp = makeApp("198.51.100.9");
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const invalid = await registrationApp.request("/api/v1/auth/register", {
      method: "POST",
      headers: defaultHeaders,
      body: JSON.stringify({ displayName: "x" }),
    });
    assert.equal(invalid.status, 400);
  }
  const limitedRegistration = await registrationApp.request(
    "/api/v1/auth/register",
    {
      method: "POST",
      headers: defaultHeaders,
      body: JSON.stringify({ displayName: "x" }),
    },
  );
  assert.equal(limitedRegistration.status, 429);
  assert.ok(Number(limitedRegistration.headers.get("retry-after")) > 0);

  const loginApp = makeApp("198.51.100.10");
  const { email } = await register(loginApp);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const failed = await loginApp.request("/api/v1/auth/login", {
      method: "POST",
      headers: defaultHeaders,
      body: JSON.stringify({ email, password: "wrong-password" }),
    });
    assert.equal(failed.status, 401);
  }
  const limitedLogin = await loginApp.request("/api/v1/auth/login", {
    method: "POST",
    headers: defaultHeaders,
    body: JSON.stringify({ email, password: "wrong-password" }),
  });
  assert.equal(limitedLogin.status, 429);
  assert.ok(Number(limitedLogin.headers.get("retry-after")) > 0);
});

test("Socket.IO accepts the same valid bearer identity and rejects unauthenticated clients", async () => {
  const app = makeApp();
  const { email } = await register(app);
  const loggedIn = await login(app, email);
  const body = await json<{ data: { accessToken: string } }>(loggedIn);

  const httpServer = createServer();
  const ioServer = new SocketServer(httpServer, { cors: { origin: ORIGIN } });
  ioServer.use(socketAuthMiddleware);
  await new Promise<void>((resolve) =>
    httpServer.listen(0, "127.0.0.1", resolve),
  );
  const address = httpServer.address() as AddressInfo;
  const url = `http://127.0.0.1:${address.port}`;

  try {
    const accepted = socketClient(url, {
      auth: { accessToken: body.data.accessToken },
      timeout: 3_000,
      reconnection: false,
    });
    await new Promise<void>((resolve, reject) => {
      accepted.once("connect", () => resolve());
      accepted.once("connect_error", reject);
    });
    assert.equal(accepted.connected, true);
    accepted.disconnect();

    const rejected = socketClient(url, {
      timeout: 3_000,
      reconnection: false,
    });
    const error = await new Promise<Error>((resolve) => {
      rejected.once("connect_error", resolve);
    });
    assert.equal(error.message, "UNAUTHENTICATED");
    rejected.disconnect();
  } finally {
    await new Promise<void>((resolve) => ioServer.close(() => resolve()));
  }
});

test("rate limiter uses fixed windows and reports retry time", () => {
  const limiter = new InMemoryRateLimiter();
  assert.equal(limiter.consume("key", 2, 1_000, 100).allowed, true);
  assert.equal(limiter.consume("key", 2, 1_000, 200).allowed, true);
  const limited = limiter.consume("key", 2, 1_000, 300);
  assert.equal(limited.allowed, false);
  assert.equal(limited.retryAfterSeconds, 1);
  assert.equal(limiter.consume("key", 2, 1_000, 1_101).allowed, true);
});

after(async () => {
  for (const email of createdEmails) {
    await db.delete(users).where(eq(users.email, email));
  }
  await closeDatabase();
});
