import { Server, type Socket } from "socket.io";
import { z } from "zod";
import type { AuthenticateToken } from "../auth/middleware.js";
import { InMemoryRateLimiter } from "../auth/rate-limiter.js";
import {
  ChatServiceError,
  isActiveConversationMember,
  listActiveConversationMemberIds,
  listPresencePeerIds,
  markConversationRead,
  recordMessagesDelivered,
  sendPersistedMessage,
} from "./service.js";

const joinSchema = z.strictObject({ conversationId: z.uuid() });
const messageSchema = z
  .strictObject({
    conversationId: z.uuid(),
    clientMessageId: z.uuid(),
    body: z.string().trim().max(5000).default(""),
    imageUrl: z
      .string()
      .trim()
      .url()
      .max(2048)
      .refine(
        (v) => /^https?:\/\//i.test(v),
        "Image URL must use HTTP or HTTPS",
      )
      .nullable()
      .default(null),
  })
  .refine((d) => d.body.length > 0 || d.imageUrl !== null, {
    message: "Message text or image URL is required",
  });
const deliveredSchema = z.strictObject({
  messageIds: z.array(z.uuid()).min(1).max(100),
});
const readSchema = z.strictObject({
  conversationId: z.uuid(),
  lastReadMessageId: z.uuid(),
});
const typingSchema = z.strictObject({ conversationId: z.uuid() });

type Ack = (
  response:
    | { ok: true; data: unknown }
    | {
        ok: false;
        error: { code: string; message: string; retryAfterSeconds?: number };
      },
) => void;
type Receipt = {
  messageId: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  deliveredAt: string | null;
  readAt: string | null;
};
type TypingEntry = {
  socketIds: Set<string>;
  timeout: ReturnType<typeof setTimeout>;
};

const userRoom = (userId: string) => `user:${userId}`;
const messageRateLimiter = new InMemoryRateLimiter();
const typingRateLimiter = new InMemoryRateLimiter();
const typingByConversation = new Map<string, Map<string, TypingEntry>>();
const TYPING_TTL_MS = 3_500;

function fail(
  ack: Ack | undefined,
  code: string,
  message: string,
  retryAfterSeconds?: number,
) {
  ack?.({
    ok: false,
    error: {
      code,
      message,
      ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
    },
  });
}

async function verifySocketSession(socket: Socket, ack?: Ack) {
  const connectedUser = socket.data.user as { id: string } | undefined;
  const clerkUserId = socket.data.clerkUserId as string | undefined;
  const clerkSessionId = socket.data.clerkSessionId as string | undefined;
  const clerkToken = socket.data.clerkToken as string | undefined;
  const authenticate = socket.data.authenticateClerkToken as
    AuthenticateToken | undefined;

  try {
    const identity =
      clerkToken && authenticate ? await authenticate(clerkToken) : null;
    if (
      !identity ||
      !connectedUser ||
      !clerkUserId ||
      !clerkSessionId ||
      identity.user.id !== connectedUser.id ||
      identity.clerkUserId !== clerkUserId ||
      identity.clerkSessionId !== clerkSessionId
    ) {
      fail(ack, "UNAUTHENTICATED", "Your Clerk session is no longer valid.");
      socket.disconnect(true);
      return null;
    }
    socket.data.user = identity.user;
    return identity.user;
  } catch {
    fail(ack, "UNAUTHENTICATED", "Your Clerk session could not be verified.");
    socket.disconnect(true);
    return null;
  }
}

function handleError(ack: Ack | undefined, error: unknown) {
  if (error instanceof ChatServiceError) {
    fail(ack, error.code, error.message);
    return;
  }
  fail(ack, "INTERNAL_ERROR", "The chat event could not be processed.");
}

async function emitPresenceSnapshot(
  io: Server,
  socket: Socket,
  userId: string,
) {
  const peerIds = await listPresencePeerIds(userId);
  const users = await Promise.all(
    peerIds.map(async (peerId) => ({
      userId: peerId,
      online: (await io.in(userRoom(peerId)).allSockets()).size > 0,
    })),
  );
  socket.emit("presence:sync", { users });
  return peerIds;
}

async function setUserOnline(io: Server, socket: Socket, userId: string) {
  // The Postgres adapter makes room membership visible across function instances.
  await socket.join(userRoom(userId));
  const wasOffline = (await io.in(userRoom(userId)).allSockets()).size <= 1;
  const peers = await emitPresenceSnapshot(io, socket, userId);
  if (wasOffline) {
    for (const peerId of peers) {
      io.to(userRoom(peerId)).emit("presence:changed", {
        userId,
        online: true,
      });
    }
  }
}

async function setUserOffline(io: Server, userId: string) {
  // The adapter removes the disconnecting socket from its room before this runs.
  if ((await io.in(userRoom(userId)).allSockets()).size > 0) return;
  const peers = await listPresencePeerIds(userId);
  for (const peerId of peers) {
    io.to(userRoom(peerId)).emit("presence:changed", {
      userId,
      online: false,
    });
  }
}

async function broadcastTyping(
  io: Server,
  conversationId: string,
  userId: string,
  active: boolean,
) {
  const memberIds = await listActiveConversationMemberIds(conversationId);
  for (const memberId of memberIds) {
    if (memberId !== userId) {
      io.to(userRoom(memberId)).emit("conversation:typing", {
        conversationId,
        userId,
        active,
      });
    }
  }
}

async function stopTyping(
  io: Server,
  conversationId: string,
  userId: string,
  socketId?: string,
) {
  const conversation = typingByConversation.get(conversationId);
  const entry = conversation?.get(userId);
  if (!entry) return;
  if (socketId) entry.socketIds.delete(socketId);
  else entry.socketIds.clear();
  if (entry.socketIds.size > 0) return;
  clearTimeout(entry.timeout);
  conversation?.delete(userId);
  if (conversation?.size === 0) typingByConversation.delete(conversationId);
  await broadcastTyping(io, conversationId, userId, false);
}

async function clearSocketTyping(io: Server, socketId: string) {
  for (const [conversationId, typingUsers] of typingByConversation) {
    for (const [userId, entry] of typingUsers) {
      if (entry.socketIds.has(socketId)) {
        await stopTyping(io, conversationId, userId, socketId);
      }
    }
  }
}

function emitReceipt(io: Server, receipt: Receipt) {
  if (receipt.senderId === receipt.recipientId) return;
  io.to(userRoom(receipt.senderId)).emit("message:receipt", receipt);
}

export function registerChatSocketHandlers(
  io: Server,
  options: { messageRateLimiter?: InMemoryRateLimiter } = {},
) {
  const limiter = options.messageRateLimiter ?? messageRateLimiter;
  io.on("connection", (socket: Socket) => {
    const user = socket.data.user as { id: string };
    void setUserOnline(io, socket, user.id).catch(() => undefined);

    socket.on("conversation:join", async (payload: unknown, ack?: Ack) => {
      const parsed = joinSchema.safeParse(payload);
      if (!parsed.success) {
        fail(ack, "VALIDATION_ERROR", "The conversation ID is invalid.");
        return;
      }
      const activeUser = await verifySocketSession(socket, ack);
      if (!activeUser) return;
      try {
        const member = await isActiveConversationMember(
          activeUser.id,
          parsed.data.conversationId,
        );
        if (!member) {
          fail(
            ack,
            "CONVERSATION_NOT_FOUND",
            "The conversation could not be found.",
          );
          return;
        }
        const peerIds = (await listPresencePeerIds(activeUser.id)).filter(
          (peerId) => peerId !== activeUser.id,
        );
        const users = await Promise.all(
          peerIds.map(async (peerId) => ({
            userId: peerId,
            online: (await io.in(userRoom(peerId)).allSockets()).size > 0,
          })),
        );
        socket.emit("presence:sync", { users });
        ack?.({
          ok: true,
          data: { conversationId: parsed.data.conversationId },
        });
      } catch (error) {
        handleError(ack, error);
      }
    });

    socket.on("message:send", async (payload: unknown, ack?: Ack) => {
      const parsed = messageSchema.safeParse(payload);
      if (!parsed.success) {
        fail(ack, "VALIDATION_ERROR", "The message payload is invalid.");
        return;
      }
      const activeUser = await verifySocketSession(socket, ack);
      if (!activeUser) return;
      const limit = limiter.consume(activeUser.id, 60, 60_000);
      if (!limit.allowed) {
        fail(
          ack,
          "RATE_LIMITED",
          "You are sending messages too quickly. Try again shortly.",
          limit.retryAfterSeconds,
        );
        return;
      }
      try {
        const result = await sendPersistedMessage(activeUser.id, parsed.data);
        // The transaction has committed before either acknowledgement or fan-out.
        ack?.({ ok: true, data: result.message });
        if (result.created) {
          for (const recipientId of result.recipientIds) {
            io.to(userRoom(recipientId)).emit("message:new", result.message);
          }
          for (const unread of result.unreadCounts) {
            io.to(userRoom(unread.userId)).emit("conversation:unread", {
              conversationId: parsed.data.conversationId,
              unreadCount: unread.unreadCount,
            });
          }
        }
      } catch (error) {
        handleError(ack, error);
      }
    });

    socket.on("messages:delivered", async (payload: unknown, ack?: Ack) => {
      const parsed = deliveredSchema.safeParse(payload);
      if (!parsed.success) {
        fail(
          ack,
          "VALIDATION_ERROR",
          "The delivery receipt payload is invalid.",
        );
        return;
      }
      const activeUser = await verifySocketSession(socket, ack);
      if (!activeUser) return;
      try {
        const result = await recordMessagesDelivered(
          activeUser.id,
          parsed.data.messageIds,
        );
        for (const receipt of result.receipts) emitReceipt(io, receipt);
        for (const unread of result.unreadCounts) {
          io.to(userRoom(activeUser.id)).emit("conversation:unread", unread);
        }
        ack?.({ ok: true, data: { recorded: result.receipts.length } });
      } catch (error) {
        handleError(ack, error);
      }
    });

    socket.on("message:read", async (payload: unknown, ack?: Ack) => {
      const parsed = readSchema.safeParse(payload);
      if (!parsed.success) {
        fail(ack, "VALIDATION_ERROR", "The read receipt payload is invalid.");
        return;
      }
      const activeUser = await verifySocketSession(socket, ack);
      if (!activeUser) return;
      try {
        const result = await markConversationRead(
          activeUser.id,
          parsed.data.conversationId,
          parsed.data.lastReadMessageId,
        );
        for (const receipt of result.receipts) emitReceipt(io, receipt);
        io.to(userRoom(activeUser.id)).emit("conversation:unread", {
          conversationId: parsed.data.conversationId,
          unreadCount: result.unreadCount,
        });
        ack?.({
          ok: true,
          data: {
            conversationId: parsed.data.conversationId,
            unreadCount: result.unreadCount,
            read: result.receipts.length,
          },
        });
      } catch (error) {
        handleError(ack, error);
      }
    });

    socket.on("typing:start", async (payload: unknown, ack?: Ack) => {
      const parsed = typingSchema.safeParse(payload);
      if (!parsed.success) {
        fail(ack, "VALIDATION_ERROR", "The typing payload is invalid.");
        return;
      }
      const activeUser = await verifySocketSession(socket, ack);
      if (!activeUser) return;
      const limit = typingRateLimiter.consume(activeUser.id, 30, 10_000);
      if (!limit.allowed) {
        fail(
          ack,
          "RATE_LIMITED",
          "Typing updates are being sent too quickly.",
          limit.retryAfterSeconds,
        );
        return;
      }
      try {
        if (
          !(await isActiveConversationMember(
            activeUser.id,
            parsed.data.conversationId,
          ))
        ) {
          fail(
            ack,
            "CONVERSATION_NOT_FOUND",
            "The conversation could not be found.",
          );
          return;
        }
        let typingUsers = typingByConversation.get(parsed.data.conversationId);
        if (!typingUsers) {
          typingUsers = new Map<string, TypingEntry>();
          typingByConversation.set(parsed.data.conversationId, typingUsers);
        }
        let entry = typingUsers.get(activeUser.id);
        const isNew = !entry;
        if (entry) {
          clearTimeout(entry.timeout);
          entry.socketIds.add(socket.id);
        } else {
          entry = {
            socketIds: new Set([socket.id]),
            timeout: setTimeout(() => {
              void stopTyping(io, parsed.data.conversationId, activeUser.id);
            }, TYPING_TTL_MS),
          };
          typingUsers.set(activeUser.id, entry);
        }
        // Refresh expiry regardless of whether another tab is already typing.
        if (!isNew) {
          entry.timeout = setTimeout(() => {
            void stopTyping(io, parsed.data.conversationId, activeUser.id);
          }, TYPING_TTL_MS);
        }
        if (isNew)
          await broadcastTyping(
            io,
            parsed.data.conversationId,
            activeUser.id,
            true,
          );
        ack?.({ ok: true, data: { expiresInMs: TYPING_TTL_MS } });
      } catch (error) {
        handleError(ack, error);
      }
    });

    socket.on("typing:stop", async (payload: unknown, ack?: Ack) => {
      const parsed = typingSchema.safeParse(payload);
      if (!parsed.success) {
        fail(ack, "VALIDATION_ERROR", "The typing payload is invalid.");
        return;
      }
      const activeUser = await verifySocketSession(socket, ack);
      if (!activeUser) return;
      try {
        if (
          !(await isActiveConversationMember(
            activeUser.id,
            parsed.data.conversationId,
          ))
        ) {
          await stopTyping(
            io,
            parsed.data.conversationId,
            activeUser.id,
            socket.id,
          );
          fail(
            ack,
            "CONVERSATION_NOT_FOUND",
            "The conversation could not be found.",
          );
          return;
        }
        await stopTyping(
          io,
          parsed.data.conversationId,
          activeUser.id,
          socket.id,
        );
        ack?.({ ok: true, data: { stopped: true } });
      } catch (error) {
        handleError(ack, error);
      }
    });

    socket.on("disconnect", () => {
      void clearSocketTyping(io, socket.id).catch(() => undefined);
      void setUserOffline(io, user.id).catch(() => undefined);
    });
  });
}
