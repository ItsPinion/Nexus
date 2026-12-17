import { Hono } from "hono";
import { z } from "zod";
import { requireAuth, type RequireAuthMiddleware } from "../auth/middleware.js";
import {
  errorResponse,
  readValidatedJson,
  successResponse,
  type ApiVariables,
} from "../http.js";
import {
  ChatServiceError,
  createDirectConversation,
  createGroupConversation,
  getMessageHistory,
  leaveConversation,
  listConversations,
  mutateGroupMembers,
} from "./service.js";

const createSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("direct"), participantId: z.uuid() }),
  z.strictObject({
    kind: z.literal("group"),
    title: z.string().trim().min(2).max(80),
    participantIds: z.array(z.uuid()).min(1).max(49),
  }),
]);
const mutationSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("add"),
    participantIds: z.array(z.uuid()).min(1).max(49),
  }),
  z.strictObject({ action: z.literal("remove"), participantId: z.uuid() }),
  z.strictObject({
    action: z.literal("transfer_owner"),
    participantId: z.uuid(),
  }),
]);

function chatError(c: Parameters<typeof errorResponse>[0], error: unknown) {
  if (error instanceof ChatServiceError) {
    return errorResponse(c, error.status, error.code, error.message);
  }
  throw error;
}

export function createConversationRoutes(
  authMiddleware: RequireAuthMiddleware = requireAuth,
) {
  const routes = new Hono<{ Variables: ApiVariables }>();
  routes.use("*", authMiddleware);

  routes.get("/", async (c) => {
    const user = c.get("currentUser");
    if (!user)
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "Authentication is required.",
      );
    try {
      return successResponse(c, {
        conversations: await listConversations(user.id),
      });
    } catch (error) {
      return chatError(c, error);
    }
  });

  routes.post("/", async (c) => {
    const parsed = await readValidatedJson(c, createSchema);
    if (!parsed.success) return parsed.response;
    const user = c.get("currentUser");
    if (!user)
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "Authentication is required.",
      );
    try {
      const conversation =
        parsed.data.kind === "direct"
          ? await createDirectConversation(user.id, parsed.data.participantId)
          : await createGroupConversation(user.id, parsed.data);
      return c.json(
        { data: { conversation }, meta: { requestId: c.get("requestId") } },
        201,
      );
    } catch (error) {
      return chatError(c, error);
    }
  });

  routes.get("/:conversationId/messages", async (c) => {
    const user = c.get("currentUser");
    if (!user)
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "Authentication is required.",
      );
    const conversationId = z.uuid().safeParse(c.req.param("conversationId"));
    if (!conversationId.success)
      return errorResponse(
        c,
        400,
        "VALIDATION_ERROR",
        "The conversation ID is invalid.",
      );
    const limit = z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .safeParse(c.req.query("limit") ?? "50");
    if (!limit.success)
      return errorResponse(
        c,
        400,
        "VALIDATION_ERROR",
        "The page size must be between 1 and 100.",
      );
    const cursor = c.req.query("cursor");
    try {
      const history = await getMessageHistory(
        user.id,
        conversationId.data,
        limit.data,
        cursor,
      );
      return successResponse(c, history);
    } catch (error) {
      return chatError(c, error);
    }
  });

  routes.patch("/:conversationId/members", async (c) => {
    const parsed = await readValidatedJson(c, mutationSchema);
    if (!parsed.success) return parsed.response;
    const user = c.get("currentUser");
    if (!user)
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "Authentication is required.",
      );
    const conversationId = z.uuid().safeParse(c.req.param("conversationId"));
    if (!conversationId.success)
      return errorResponse(
        c,
        400,
        "VALIDATION_ERROR",
        "The conversation ID is invalid.",
      );
    try {
      const conversation = await mutateGroupMembers(
        user.id,
        conversationId.data,
        parsed.data,
      );
      return successResponse(c, { conversation });
    } catch (error) {
      return chatError(c, error);
    }
  });

  routes.post("/:conversationId/leave", async (c) => {
    const user = c.get("currentUser");
    if (!user)
      return errorResponse(
        c,
        401,
        "UNAUTHENTICATED",
        "Authentication is required.",
      );
    const conversationId = z.uuid().safeParse(c.req.param("conversationId"));
    if (!conversationId.success)
      return errorResponse(
        c,
        400,
        "VALIDATION_ERROR",
        "The conversation ID is invalid.",
      );
    try {
      await leaveConversation(user.id, conversationId.data);
      return successResponse(c, { left: true });
    } catch (error) {
      return chatError(c, error);
    }
  });

  return routes;
}
