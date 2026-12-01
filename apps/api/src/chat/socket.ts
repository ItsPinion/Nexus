import { Server, type Socket } from "socket.io";
import { z } from "zod";
import { authenticateAccessToken } from "../auth/service.js";
import { InMemoryRateLimiter } from "../auth/rate-limiter.js";
import {
  ChatServiceError,
  isActiveConversationMember,
  sendPersistedMessage,
} from "./service.js";

const joinSchema = z.strictObject({ conversationId: z.uuid() });
const messageSchema = z.strictObject({
  conversationId: z.uuid(),
  clientMessageId: z.uuid(),
  body: z.string().trim().min(1).max(5000),
});
type Ack = (
  response:
    | { ok: true; data: unknown }
    | {
        ok: false;
        error: { code: string; message: string; retryAfterSeconds?: number };
      },
) => void;
const userRoom = (userId: string) => `user:${userId}`;
const messageRateLimiter = new InMemoryRateLimiter();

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
  const token = socket.handshake.auth?.accessToken;
  try {
    const identity =
      typeof token === "string" ? await authenticateAccessToken(token) : null;
    const connectedUser = socket.data.user as { id: string } | undefined;
    if (
      !identity ||
      !connectedUser ||
      identity.user.id !== connectedUser.id ||
      identity.sessionFamilyId !== socket.data.sessionFamilyId
    ) {
      fail(ack, "UNAUTHENTICATED", "Your session is no longer valid.");
      return null;
    }
    socket.data.user = identity.user;
    return identity.user;
  } catch {
    fail(ack, "UNAUTHENTICATED", "Your session could not be verified.");
    return null;
  }
}

function handleError(ack: Ack | undefined, error: unknown) {
  if (error instanceof ChatServiceError) {
    fail(ack, error.code, error.message);
    return;
  }
  fail(ack, "INTERNAL_ERROR", "The message could not be processed.");
}

export function registerChatSocketHandlers(io: Server) {
  io.on("connection", (socket: Socket) => {
    const user = socket.data.user as { id: string };
    void socket.join(userRoom(user.id));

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
      const limit = messageRateLimiter.consume(activeUser.id, 60, 60_000);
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
        }
      } catch (error) {
        handleError(ack, error);
      }
    });
  });
}
