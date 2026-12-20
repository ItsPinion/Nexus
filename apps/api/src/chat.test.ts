import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Server } from "socket.io";
import {
  io as createClient,
  type Socket as ClientSocket,
} from "socket.io-client";
import { closeDatabase, db, users } from "@nexus/db";
import type { PublicUser } from "./auth/service.js";
import {
  createSocketAuthMiddleware,
  type AuthenticateToken,
  type AuthenticatedIdentity,
} from "./auth/middleware.js";
import { createApp } from "./server.js";
import { InMemoryRateLimiter } from "./auth/rate-limiter.js";
import { registerChatSocketHandlers } from "./chat/socket.js";

type ApiResult<T> = { data: T } | { error: { code: string; message: string } };
type MessageData = {
  id: string;
  conversationId: string;
  body: string;
  sender: { id: string };
};
type Ack =
  | { ok: true; data: MessageData }
  | {
      ok: false;
      error: { code: string; message: string; retryAfterSeconds?: number };
    };
type JoinAck = {
  ok: boolean;
  data?: unknown;
  error?: { code: string; message: string };
};

const testIdentities = new Map<string, AuthenticatedIdentity>();
const authenticateTestToken: AuthenticateToken = async (token) =>
  testIdentities.get(token) ?? null;
const app = createApp({ authenticate: authenticateTestToken });

async function createTestUser(
  label: string,
): Promise<{ user: PublicUser; token: string }> {
  const email = `phase5-${label}-${crypto.randomUUID()}@example.test`;
  const [record] = await db
    .insert(users)
    .values({
      email,
      displayName: `Phase 5 ${label}`,
    })
    .returning({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    });
  assert.ok(record);
  const user: PublicUser = record;
  const token = crypto.randomUUID();
  testIdentities.set(token, {
    user,
    clerkUserId: `user_test_${user.id}`,
    clerkSessionId: `sess_test_${user.id}`,
  });
  return { user, token };
}

async function request<T>(
  token: string | undefined,
  path: string,
  method = "GET",
  body?: unknown,
): Promise<{ status: number; payload: ApiResult<T> }> {
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  const response = await app.request(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: response.status,
    payload: (await response.json()) as ApiResult<T>,
  };
}

function connectClient(url: string, token: string): Promise<ClientSocket> {
  const socket = createClient(url, {
    autoConnect: false,
    auth: { token },
    reconnection: false,
    transports: ["websocket"],
  });
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Socket connection timed out")),
      5000,
    );
    socket.once("connect", () => {
      clearTimeout(timeout);
      resolve(socket);
    });
    socket.once("connect_error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    socket.connect();
  });
}

function send(
  socket: ClientSocket,
  payload: {
    conversationId: string;
    clientMessageId: string;
    body: string;
  },
): Promise<Ack> {
  return new Promise((resolve) =>
    socket.emit("message:send", payload, (ack: Ack) => resolve(ack)),
  );
}

function expectMessage(
  socket: ClientSocket,
  conversationId: string,
): Promise<MessageData> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("message:new event timed out")),
      5000,
    );
    socket.on("message:new", function handler(message: MessageData) {
      if (message.conversationId !== conversationId) return;
      clearTimeout(timeout);
      socket.off("message:new", handler);
      resolve(message);
    });
  });
}

function emitAck(
  socket: ClientSocket,
  event: string,
  payload: unknown,
): Promise<JoinAck> {
  return new Promise((resolve) =>
    socket.emit(event, payload, (ack: JoinAck) => resolve(ack)),
  );
}

function expectSocketEvent<T>(
  socket: ClientSocket,
  event: string,
  predicate: (payload: T) => boolean,
  timeoutMs = 5000,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error(`${event} event timed out`)),
      timeoutMs,
    );
    const handler = (payload: T) => {
      if (!predicate(payload)) return;
      clearTimeout(timeout);
      socket.off(event, handler);
      resolve(payload);
    };
    socket.on(event, handler);
  });
}

function expectNoSocketEvent<T>(
  socket: ClientSocket,
  event: string,
  predicate: (payload: T) => boolean,
  durationMs: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const handler = (payload: T) => {
      if (!predicate(payload)) return;
      clearTimeout(timeout);
      socket.off(event, handler);
      reject(new Error(`Unexpected ${event} event`));
    };
    const timeout = setTimeout(() => {
      socket.off(event, handler);
      resolve();
    }, durationMs);
    socket.on(event, handler);
  });
}

function onceNoMessage(
  socket: ClientSocket,
  conversationId: string,
  durationMs: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const handler = (message: MessageData) => {
      if (message.conversationId === conversationId) {
        clearTimeout(timeout);
        socket.off("message:new", handler);
        reject(new Error("A removed member received a later group message"));
      }
    };
    const timeout = setTimeout(() => {
      socket.off("message:new", handler);
      resolve();
    }, durationMs);
    socket.on("message:new", handler);
  });
}

after(async () => {
  testIdentities.clear();
  await closeDatabase();
});

test("Phases 5–6 chat messaging, presence, typing, receipts, unread state and authorization", async () => {
  const owner = await createTestUser("owner");
  const member = await createTestUser("member");
  const third = await createTestUser("third");
  const outsider = await createTestUser("outsider");

  const unauthenticated = await request(undefined, "/api/v1/conversations");
  assert.equal(unauthenticated.status, 401);

  const direct = await request<{ conversation: { id: string; kind: string } }>(
    owner.token,
    "/api/v1/conversations",
    "POST",
    { kind: "direct", participantId: member.user.id },
  );
  assert.equal(direct.status, 201);
  assert.ok("data" in direct.payload);
  const directId = direct.payload.data.conversation.id;

  const sameDirect = await request<{ conversation: { id: string } }>(
    member.token,
    "/api/v1/conversations",
    "POST",
    { kind: "direct", participantId: owner.user.id },
  );
  assert.equal(sameDirect.status, 201);
  assert.ok("data" in sameDirect.payload);
  assert.equal(sameDirect.payload.data.conversation.id, directId);

  const groupResponse = await request<{
    conversation: { id: string; members: { id: string; role: string }[] };
  }>(owner.token, "/api/v1/conversations", "POST", {
    kind: "group",
    title: "Phase 5 integration",
    participantIds: [member.user.id, third.user.id],
  });
  assert.equal(groupResponse.status, 201);
  assert.ok("data" in groupResponse.payload);
  const groupId = groupResponse.payload.data.conversation.id;
  assert.equal(groupResponse.payload.data.conversation.members.length, 3);
  assert.equal(
    groupResponse.payload.data.conversation.members.find(
      (item) => item.id === owner.user.id,
    )?.role,
    "owner",
  );

  const outsiderHistory = await request(
    outsider.token,
    `/api/v1/conversations/${groupId}/messages`,
  );
  assert.equal(outsiderHistory.status, 404);

  const httpServer = createServer();
  const ioServer = new Server(httpServer);
  ioServer.use(createSocketAuthMiddleware(authenticateTestToken));
  registerChatSocketHandlers(ioServer, {
    messageRateLimiter: new InMemoryRateLimiter(() => 1_000),
  });
  await new Promise<void>((resolve) =>
    httpServer.listen(0, "127.0.0.1", resolve),
  );
  const address = httpServer.address() as AddressInfo;
  const url = `http://127.0.0.1:${address.port}`;
  const sockets: ClientSocket[] = [];

  try {
    const ownerSocket = await connectClient(url, owner.token);
    sockets.push(ownerSocket);
    const memberOnline = expectSocketEvent<{ userId: string; online: boolean }>(
      ownerSocket,
      "presence:changed",
      (event) => event.userId === member.user.id && event.online,
    );
    const memberSocket = await connectClient(url, member.token);
    sockets.push(memberSocket);
    await memberOnline;
    const secondMemberSocket = await connectClient(url, member.token);
    sockets.push(secondMemberSocket);
    const outsiderSocket = await connectClient(url, outsider.token);
    sockets.push(outsiderSocket);

    const ownerJoin = await new Promise<JoinAck>((resolve) =>
      ownerSocket.emit(
        "conversation:join",
        { conversationId: groupId },
        (ack: JoinAck) => resolve(ack),
      ),
    );
    assert.equal(ownerJoin.ok, true);
    const outsiderJoin = await new Promise<JoinAck>((resolve) =>
      outsiderSocket.emit(
        "conversation:join",
        { conversationId: groupId },
        (ack: JoinAck) => resolve(ack),
      ),
    );
    assert.equal(outsiderJoin.ok, false);

    const clientMessageId = crypto.randomUUID();
    const payload = {
      conversationId: groupId,
      clientMessageId,
      body: "Persist before acknowledgement",
    };
    const delivered = expectMessage(memberSocket, groupId);
    const ack = await send(ownerSocket, payload);
    if (!ack.ok) throw new Error(ack.error.message);
    const received = await delivered;
    assert.equal(received.id, ack.data.id);
    assert.equal(received.body, payload.body);

    const unreadBeforeDelivery = await request<{
      conversations: { id: string; unreadCount: number }[];
    }>(member.token, "/api/v1/conversations");
    assert.ok("data" in unreadBeforeDelivery.payload);
    assert.equal(
      unreadBeforeDelivery.payload.data.conversations.find(
        (item) => item.id === groupId,
      )?.unreadCount,
      1,
    );

    const deliveredReceipt = expectSocketEvent<{
      messageId: string;
      recipientId: string;
      deliveredAt: string | null;
    }>(
      ownerSocket,
      "message:receipt",
      (receipt) =>
        receipt.messageId === received.id &&
        receipt.recipientId === member.user.id &&
        Boolean(receipt.deliveredAt),
    );
    const deliveredAck = await emitAck(memberSocket, "messages:delivered", {
      messageIds: [received.id],
    });
    assert.equal(deliveredAck.ok, true);
    await deliveredReceipt;

    const readReceipt = expectSocketEvent<{
      messageId: string;
      recipientId: string;
      readAt: string | null;
    }>(
      ownerSocket,
      "message:receipt",
      (receipt) =>
        receipt.messageId === received.id &&
        receipt.recipientId === member.user.id &&
        Boolean(receipt.readAt),
    );
    const readAck = await emitAck(memberSocket, "message:read", {
      conversationId: groupId,
      lastReadMessageId: received.id,
    });
    if (!readAck.ok)
      throw new Error(
        "Read receipt rejected: " + JSON.stringify(readAck.error),
      );
    await readReceipt;
    const unreadAfterRead = await request<{
      conversations: { id: string; unreadCount: number }[];
    }>(member.token, "/api/v1/conversations");
    assert.ok("data" in unreadAfterRead.payload);
    assert.equal(
      unreadAfterRead.payload.data.conversations.find(
        (item) => item.id === groupId,
      )?.unreadCount,
      0,
    );

    const retry = await send(ownerSocket, payload);
    if (!retry.ok) throw new Error(retry.error.message);
    assert.equal(retry.data.id, ack.data.id);

    const conflict = await send(ownerSocket, {
      ...payload,
      body: "Different content",
    });
    assert.equal(conflict.ok, false);
    if (conflict.ok) throw new Error("Idempotency conflict was not rejected");
    assert.equal(conflict.error.code, "IDEMPOTENCY_CONFLICT");

    const outsiderSend = await send(outsiderSocket, {
      conversationId: groupId,
      clientMessageId: crypto.randomUUID(),
      body: "Not allowed",
    });
    assert.equal(outsiderSend.ok, false);
    if (outsiderSend.ok) throw new Error("Non-member message was accepted");
    assert.equal(outsiderSend.error.code, "CONVERSATION_NOT_FOUND");

    const second = await send(ownerSocket, {
      conversationId: groupId,
      clientMessageId: crypto.randomUUID(),
      body: "Second persisted message",
    });
    const thirdMessage = await send(ownerSocket, {
      conversationId: groupId,
      clientMessageId: crypto.randomUUID(),
      body: "Third persisted message",
    });
    if (!second.ok) throw new Error(second.error.message);
    if (!thirdMessage.ok) throw new Error(thirdMessage.error.message);

    const unreadAfterNewMessages = await request<{
      conversations: { id: string; unreadCount: number }[];
    }>(member.token, "/api/v1/conversations");
    assert.ok("data" in unreadAfterNewMessages.payload);
    assert.equal(
      unreadAfterNewMessages.payload.data.conversations.find(
        (item) => item.id === groupId,
      )?.unreadCount,
      2,
    );

    const secondDeliveryReceipt = expectSocketEvent<{
      messageId: string;
      deliveredAt: string | null;
    }>(
      ownerSocket,
      "message:receipt",
      (receipt) =>
        receipt.messageId === second.data.id && Boolean(receipt.deliveredAt),
    );
    const thirdDeliveryReceipt = expectSocketEvent<{
      messageId: string;
      deliveredAt: string | null;
    }>(
      ownerSocket,
      "message:receipt",
      (receipt) =>
        receipt.messageId === thirdMessage.data.id &&
        Boolean(receipt.deliveredAt),
    );
    const batchDelivered = await emitAck(memberSocket, "messages:delivered", {
      messageIds: [second.data.id, thirdMessage.data.id],
    });
    assert.equal(batchDelivered.ok, true);
    await Promise.all([secondDeliveryReceipt, thirdDeliveryReceipt]);

    const secondReadReceipt = expectSocketEvent<{
      messageId: string;
      readAt: string | null;
    }>(
      ownerSocket,
      "message:receipt",
      (receipt) =>
        receipt.messageId === second.data.id && Boolean(receipt.readAt),
    );
    const thirdReadReceipt = expectSocketEvent<{
      messageId: string;
      readAt: string | null;
    }>(
      ownerSocket,
      "message:receipt",
      (receipt) =>
        receipt.messageId === thirdMessage.data.id && Boolean(receipt.readAt),
    );
    const readLatest = await emitAck(memberSocket, "message:read", {
      conversationId: groupId,
      lastReadMessageId: thirdMessage.data.id,
    });
    assert.equal(readLatest.ok, true);
    await Promise.all([secondReadReceipt, thirdReadReceipt]);

    const unreadAfterReadLatest = await request<{
      conversations: { id: string; unreadCount: number }[];
    }>(member.token, "/api/v1/conversations");
    assert.ok("data" in unreadAfterReadLatest.payload);
    assert.equal(
      unreadAfterReadLatest.payload.data.conversations.find(
        (item) => item.id === groupId,
      )?.unreadCount,
      0,
    );

    const typingStarted = expectSocketEvent<{
      conversationId: string;
      userId: string;
      active: boolean;
    }>(
      ownerSocket,
      "conversation:typing",
      (event) =>
        event.conversationId === groupId &&
        event.userId === member.user.id &&
        event.active,
    );
    const typingAck = await emitAck(memberSocket, "typing:start", {
      conversationId: groupId,
    });
    assert.equal(typingAck.ok, true);
    await typingStarted;
    const typingStopped = expectSocketEvent<{
      conversationId: string;
      userId: string;
      active: boolean;
    }>(
      ownerSocket,
      "conversation:typing",
      (event) =>
        event.conversationId === groupId &&
        event.userId === member.user.id &&
        !event.active,
    );
    const stopAck = await emitAck(memberSocket, "typing:stop", {
      conversationId: groupId,
    });
    assert.equal(stopAck.ok, true);
    await typingStopped;

    const typingExpiryStart = expectSocketEvent<{
      conversationId: string;
      userId: string;
      active: boolean;
    }>(
      ownerSocket,
      "conversation:typing",
      (event) =>
        event.conversationId === groupId &&
        event.userId === member.user.id &&
        event.active,
    );
    await emitAck(memberSocket, "typing:start", { conversationId: groupId });
    await typingExpiryStart;
    const typingExpiryStop = expectSocketEvent<{
      conversationId: string;
      userId: string;
      active: boolean;
    }>(
      ownerSocket,
      "conversation:typing",
      (event) =>
        event.conversationId === groupId &&
        event.userId === member.user.id &&
        !event.active,
      5000,
    );
    await typingExpiryStop;

    const unauthorizedRead = await emitAck(outsiderSocket, "message:read", {
      conversationId: groupId,
      lastReadMessageId: thirdMessage.data.id,
    });
    assert.equal(unauthorizedRead.ok, false);

    const history = await request<{
      messages: { id: string; body: string }[];
      nextCursor: string | null;
      hasMore: boolean;
    }>(member.token, `/api/v1/conversations/${groupId}/messages?limit=2`);
    assert.equal(history.status, 200);
    assert.ok("data" in history.payload);
    assert.equal(history.payload.data.messages.length, 2);
    assert.equal(history.payload.data.hasMore, true);
    assert.ok(history.payload.data.nextCursor);
    const older = await request<{
      messages: { id: string }[];
      hasMore: boolean;
    }>(
      member.token,
      `/api/v1/conversations/${groupId}/messages?limit=2&cursor=${encodeURIComponent(history.payload.data.nextCursor!)}`,
    );
    assert.equal(older.status, 200);
    assert.ok("data" in older.payload);
    assert.equal(older.payload.data.messages.length, 1);
    assert.equal(older.payload.data.hasMore, false);

    const invalidCursor = await request(
      member.token,
      `/api/v1/conversations/${groupId}/messages?cursor=bad`,
    );
    assert.equal(invalidCursor.status, 400);

    const nonOwnerMutation = await request(
      member.token,
      `/api/v1/conversations/${groupId}/members`,
      "PATCH",
      {
        action: "add",
        participantIds: [outsider.user.id],
      },
    );
    assert.equal(nonOwnerMutation.status, 403);

    const removeMember = await request(
      owner.token,
      `/api/v1/conversations/${groupId}/members`,
      "PATCH",
      {
        action: "remove",
        participantId: member.user.id,
      },
    );
    assert.equal(removeMember.status, 200);

    const removedHistory = await request(
      member.token,
      `/api/v1/conversations/${groupId}/messages`,
    );
    assert.equal(removedHistory.status, 404);

    const removedSend = await send(memberSocket, {
      conversationId: groupId,
      clientMessageId: crypto.randomUUID(),
      body: "Membership has ended",
    });
    assert.equal(removedSend.ok, false);

    const noStaleDelivery = onceNoMessage(memberSocket, groupId, 300);
    const afterRemoval = await send(ownerSocket, {
      conversationId: groupId,
      clientMessageId: crypto.randomUUID(),
      body: "Only active members receive this",
    });
    assert.equal(afterRemoval.ok, true);
    await noStaleDelivery;

    const ownerLeave = await request(
      owner.token,
      `/api/v1/conversations/${groupId}/leave`,
      "POST",
    );
    assert.equal(ownerLeave.status, 409);

    const transfer = await request(
      owner.token,
      `/api/v1/conversations/${groupId}/members`,
      "PATCH",
      {
        action: "transfer_owner",
        participantId: third.user.id,
      },
    );
    assert.equal(transfer.status, 200);

    const leave = await request(
      owner.token,
      `/api/v1/conversations/${groupId}/leave`,
      "POST",
    );
    assert.equal(leave.status, 200);

    const addFormerMember = await request(
      third.token,
      `/api/v1/conversations/${groupId}/members`,
      "PATCH",
      {
        action: "add",
        participantIds: [member.user.id],
      },
    );
    assert.equal(addFormerMember.status, 200);

    const memberList = await request<{ conversations: { id: string }[] }>(
      member.token,
      "/api/v1/conversations",
    );
    assert.equal(memberList.status, 200);
    assert.ok("data" in memberList.payload);
    assert.ok(
      memberList.payload.data.conversations.some((item) => item.id === groupId),
    );

    const directHistory = await request(
      member.token,
      `/api/v1/conversations/${directId}/messages`,
    );
    assert.equal(directHistory.status, 200);

    // Six owner sends above have already consumed six attempts. The documented
    // per-user allowance is 60 attempts per minute, across all socket sessions.
    const rateLimitAttempts = await Promise.all(
      Array.from({ length: 54 }, (_, index) =>
        send(ownerSocket, {
          conversationId: directId,
          clientMessageId: crypto.randomUUID(),
          body: `Rate-limit verification ${index}`,
        }),
      ),
    );
    for (const allowed of rateLimitAttempts) {
      assert.equal(allowed.ok, true);
    }
    const limited = await send(ownerSocket, {
      conversationId: directId,
      clientMessageId: crypto.randomUUID(),
      body: "This attempt must be rate limited",
    });
    assert.equal(limited.ok, false);
    if (limited.ok)
      throw new Error("The 61st message attempt was not rate limited");
    assert.equal(limited.error.code, "RATE_LIMITED");
    assert.ok((limited.error.retryAfterSeconds ?? 0) > 0);

    const noPrematureOffline = expectNoSocketEvent<{
      userId: string;
      online: boolean;
    }>(
      ownerSocket,
      "presence:changed",
      (event) => event.userId === member.user.id && !event.online,
      150,
    );
    memberSocket.disconnect();
    await noPrematureOffline;
    const presenceOffline = expectSocketEvent<{
      userId: string;
      online: boolean;
    }>(
      ownerSocket,
      "presence:changed",
      (event) => event.userId === member.user.id && !event.online,
    );
    secondMemberSocket.disconnect();
    await presenceOffline;

    ownerSocket.disconnect();
    assert.equal(ownerSocket.connected, false);

    // Exercise repeated transport loss/recovery with the same authenticated
    // client, then verify the recovered socket can still use chat handlers.
    for (let cycle = 1; cycle <= 30; cycle += 1) {
      memberSocket.disconnect();
      await new Promise<void>((resolve) => setTimeout(resolve, 75));
      const reconnected = new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error(`Socket reconnect cycle ${cycle} timed out`)),
          5000,
        );
        memberSocket.once("connect", () => {
          clearTimeout(timeout);
          resolve();
        });
        memberSocket.once("connect_error", (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });
      memberSocket.connect();
      await reconnected;
      const rejoin = await emitAck(memberSocket, "conversation:join", {
        conversationId: directId,
      });
      assert.equal(rejoin.ok, true, `rejoin failed in cycle ${cycle}`);
    }
    assert.equal(memberSocket.connected, true);

    // Hold a recovered authenticated connection for 30 seconds while sending
    // periodic application-level membership checks over the live transport.
    for (let interval = 1; interval <= 15; interval += 1) {
      await new Promise<void>((resolve) => setTimeout(resolve, 2000));
      assert.equal(memberSocket.connected, true);
      const keepAlive = await emitAck(memberSocket, "conversation:join", {
        conversationId: directId,
      });
      assert.equal(
        keepAlive.ok,
        true,
        `soak check failed at interval ${interval}`,
      );
    }
  } finally {
    for (const socket of sockets) socket.disconnect();
    await new Promise<void>((resolve) => ioServer.close(() => resolve()));
  }
});

test("the authenticated people directory returns minimal results and excludes the current user", async () => {
  const owner = await createTestUser("directory-owner");
  const target = await createTestUser("directory-target");

  const unauthenticated = await request(
    undefined,
    "/api/v1/users/directory?q=directory-target",
  );
  assert.equal(unauthenticated.status, 401);

  const shortQuery = await request(owner.token, "/api/v1/users/directory?q=x");
  assert.equal(shortQuery.status, 400);

  const result = await request<{
    users: Array<{ id: string; displayName: string; email?: string }>;
  }>(owner.token, "/api/v1/users/directory?q=directory-target");
  assert.equal(result.status, 200);
  assert.ok("data" in result.payload);
  assert.deepEqual(result.payload.data.users, [
    { id: target.user.id, displayName: target.user.displayName },
  ]);
  assert.equal(
    result.payload.data.users.some((person) => person.id === owner.user.id),
    false,
  );
  assert.equal("email" in result.payload.data.users[0]!, false);
});
