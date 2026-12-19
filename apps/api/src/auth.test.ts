import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Server } from "socket.io";
import { io as createSocketClient } from "socket.io-client";
import { closeDatabase, db, users } from "@nexus/db";
import { eq } from "drizzle-orm";
import {
  createSocketAuthMiddleware,
  type AuthenticateToken,
} from "./auth/middleware.js";
import { createApp } from "./server.js";
import { registerChatSocketHandlers } from "./chat/socket.js";
import { syncClerkUser } from "./auth/service.js";

const userId = randomUUID();
const tokenToIdentity = new Map<
  string,
  {
    user: {
      id: string;
      email: string;
      displayName: string;
      role: "user" | "admin";
    };
    clerkUserId: string;
    clerkSessionId: string;
  }
>();

const authenticate: AuthenticateToken = async (token) =>
  tokenToIdentity.get(token) ?? null;

function testApp() {
  return createApp({ authenticate });
}

after(async () => {
  tokenToIdentity.clear();
  await closeDatabase();
});

test("protected API routes reject requests without a Clerk bearer token", async () => {
  const response = await testApp().request("/api/v1/users/me");
  assert.equal(response.status, 401);
  const body = await response.json();
  assert.equal(body.error.code, "UNAUTHENTICATED");
});

test("a verified Clerk identity is attached to the Nexus profile context", async () => {
  const token = randomUUID();
  tokenToIdentity.set(token, {
    user: {
      id: userId,
      email: "clerk-user@example.test",
      displayName: "Clerk User",
      role: "user",
    },
    clerkUserId: "user_test_clerk_123",
    clerkSessionId: "sess_test_123",
  });

  const response = await testApp().request("/api/v1/users/me", {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 200);
  const body = (await response.json()) as {
    data: {
      user: { id: string; email: string; displayName: string; role: string };
    };
  };
  assert.deepEqual(body.data.user, {
    id: userId,
    email: "clerk-user@example.test",
    displayName: "Clerk User",
    role: "user",
  });
});

test("invalid Clerk credentials are rejected and the old password endpoints are gone", async () => {
  const invalid = await testApp().request("/api/v1/users/me", {
    headers: { authorization: "Bearer not-a-valid-clerk-token" },
  });
  assert.equal(invalid.status, 401);

  const legacyLogin = await testApp().request("/api/v1/auth/login", {
    method: "POST",
  });
  assert.equal(legacyLogin.status, 404);
});

test("Socket.IO accepts mapped Clerk sessions and rejects missing or invalid tokens", async () => {
  const token = randomUUID();
  tokenToIdentity.set(token, {
    user: {
      id: userId,
      email: "socket-user@example.test",
      displayName: "Socket User",
      role: "user",
    },
    clerkUserId: "user_socket_test",
    clerkSessionId: "sess_socket_test",
  });

  const httpServer = createServer();
  const ioServer = new Server(httpServer, { transports: ["websocket"] });
  ioServer.use(createSocketAuthMiddleware(authenticate));
  registerChatSocketHandlers(ioServer);
  ioServer.on("connection", (socket) => {
    socket.emit("identity:ready", {
      userId: (socket.data.user as { id: string }).id,
      clerkUserId: socket.data.clerkUserId,
      clerkSessionId: socket.data.clerkSessionId,
    });
  });

  await new Promise<void>((resolve) =>
    httpServer.listen(0, "127.0.0.1", resolve),
  );
  const address = httpServer.address() as AddressInfo;
  const url = `http://127.0.0.1:${address.port}`;

  try {
    const client = createSocketClient(url, {
      transports: ["websocket"],
      auth: { token },
      reconnection: false,
    });
    const identity = new Promise<{
      userId: string;
      clerkUserId: string;
      clerkSessionId: string;
    }>((resolve, reject) => {
      client.once("identity:ready", resolve);
      client.once("connect_error", reject);
      setTimeout(
        () => reject(new Error("Socket identity timed out")),
        5_000,
      ).unref();
    });
    assert.deepEqual(await identity, {
      userId,
      clerkUserId: "user_socket_test",
      clerkSessionId: "sess_socket_test",
    });

    // An established transport must not keep authorizing chat events after
    // the identity verifier no longer accepts its Clerk session token.
    tokenToIdentity.delete(token);
    const disconnected = new Promise<string>((resolve) => {
      client.once("disconnect", resolve);
    });
    const revokedEvent = new Promise<{ ok: false; error: { code: string } }>(
      (resolve) => {
        client.emit(
          "conversation:join",
          { conversationId: randomUUID() },
          resolve,
        );
      },
    );
    assert.equal((await revokedEvent).error.code, "UNAUTHENTICATED");
    assert.equal(await disconnected, "io server disconnect");
    client.disconnect();

    const rejected = createSocketClient(url, {
      transports: ["websocket"],
      auth: { token: "unknown-token" },
      reconnection: false,
    });
    const rejection = new Promise<string>((resolve) => {
      rejected.once("connect_error", (error) => resolve(error.message));
    });
    assert.equal(await rejection, "UNAUTHENTICATED");
    rejected.disconnect();
  } finally {
    await new Promise<void>((resolve) => ioServer.close(() => resolve()));
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
});

test("first Clerk sign-in links a verified email to the existing Nexus UUID and role", async () => {
  const email = `legacy-${randomUUID()}@example.test`;
  const [legacy] = await db
    .insert(users)
    .values({ email, displayName: "Existing Nexus Profile", role: "admin" })
    .returning({ id: users.id });
  assert.ok(legacy);

  const linked = await syncClerkUser({
    id: `user_${randomUUID()}`,
    primaryEmailAddressId: "email_primary",
    emailAddresses: [
      {
        id: "email_primary",
        emailAddress: email,
        verification: { status: "verified" },
      },
    ],
    firstName: "Clerk",
    lastName: "Member",
  });

  assert.equal(linked.id, legacy.id);
  assert.equal(linked.email, email);
  assert.equal(linked.displayName, "Existing Nexus Profile");
  assert.equal(linked.role, "admin");

  const [stored] = await db
    .select({ clerkUserId: users.clerkUserId })
    .from(users)
    .where(eq(users.id, legacy.id))
    .limit(1);
  assert.ok(stored?.clerkUserId?.startsWith("user_"));
});

test("Clerk cannot claim an existing Nexus email unless its primary address is verified", async () => {
  const email = `unverified-${randomUUID()}@example.test`;
  await assert.rejects(
    syncClerkUser({
      id: `user_${randomUUID()}`,
      primaryEmailAddressId: "email_primary",
      emailAddresses: [
        {
          id: "email_primary",
          emailAddress: email,
          verification: { status: "unverified" },
        },
      ],
      firstName: null,
      lastName: null,
    }),
    /verified primary email/i,
  );
});

test("first Clerk sign-in provisions a Nexus profile for a new verified identity", async () => {
  const email = `new-clerk-${randomUUID()}@example.test`;
  const clerkUserId = `user_${randomUUID()}`;
  const created = await syncClerkUser({
    id: clerkUserId,
    primaryEmailAddressId: "email_primary",
    emailAddresses: [
      {
        id: "email_primary",
        emailAddress: email,
        verification: { status: "verified" },
      },
    ],
    firstName: "New",
    lastName: "Member",
  });

  assert.equal(created.email, email);
  assert.equal(created.displayName, "New Member");
  assert.equal(created.role, "user");
  const [stored] = await db
    .select({ clerkUserId: users.clerkUserId })
    .from(users)
    .where(eq(users.id, created.id))
    .limit(1);
  assert.equal(stored?.clerkUserId, clerkUserId);
});

test("a verified email already linked to another Clerk identity cannot be claimed", async () => {
  const email = `claimed-${randomUUID()}@example.test`;
  const firstClerkId = `user_${randomUUID()}`;
  await syncClerkUser({
    id: firstClerkId,
    primaryEmailAddressId: "email_primary",
    emailAddresses: [
      {
        id: "email_primary",
        emailAddress: email,
        verification: { status: "verified" },
      },
    ],
    firstName: "First",
    lastName: "Identity",
  });

  await assert.rejects(
    syncClerkUser({
      id: `user_${randomUUID()}`,
      primaryEmailAddressId: "email_primary",
      emailAddresses: [
        {
          id: "email_primary",
          emailAddress: email,
          verification: { status: "verified" },
        },
      ],
      firstName: "Second",
      lastName: "Identity",
    }),
    /already linked to another identity/i,
  );
});
