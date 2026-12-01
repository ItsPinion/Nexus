import {
  and,
  count,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";
import {
  conversationMembers,
  conversations,
  db,
  messages,
  messageReceipts,
  users,
} from "@nexus/db";

export class ChatServiceError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ChatServiceError";
  }
}

export type MessagePayload = {
  id: string;
  conversationId: string;
  body: string;
  imageUrl: string | null;
  createdAt: string;
  sender: { id: string; displayName: string };
};
export type ConversationPayload = {
  id: string;
  kind: "direct" | "group";
  title: string | null;
  createdAt: string;
  updatedAt: string;
  members: { id: string; displayName: string; role: "owner" | "member" }[];
  lastMessage: MessagePayload | null;
  unreadCount: number;
};

function toMessage(row: {
  id: string;
  conversationId: string;
  body: string;
  imageUrl: string | null;
  createdAt: Date;
  senderId: string;
  senderDisplayName: string;
}): MessagePayload {
  return {
    id: row.id,
    conversationId: row.conversationId,
    body: row.body,
    imageUrl: row.imageUrl,
    createdAt: row.createdAt.toISOString(),
    sender: { id: row.senderId, displayName: row.senderDisplayName },
  };
}
function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(`${createdAt.toISOString()}~${id}`, "utf8").toString(
    "base64url",
  );
}
function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  try {
    if (!/^[A-Za-z0-9_-]{1,256}$/.test(cursor)) throw new Error("Invalid");
    const value = Buffer.from(cursor, "base64url").toString("utf8");
    const split = value.lastIndexOf("~");
    const createdAt = new Date(value.slice(0, split));
    const id = value.slice(split + 1);
    if (
      split < 0 ||
      Number.isNaN(createdAt.getTime()) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id,
      )
    )
      throw new Error("Invalid");
    return { createdAt, id };
  } catch {
    throw new ChatServiceError(
      400,
      "INVALID_CURSOR",
      "The message cursor is invalid.",
    );
  }
}
async function requireConversationMember(
  conversationId: string,
  userId: string,
) {
  const [member] = await db
    .select({ id: conversationMembers.id, role: conversationMembers.role })
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, userId),
        isNull(conversationMembers.leftAt),
      ),
    )
    .limit(1);
  if (!member)
    throw new ChatServiceError(
      404,
      "CONVERSATION_NOT_FOUND",
      "The conversation could not be found.",
    );
  return member;
}

export async function createDirectConversation(
  actorId: string,
  participantId: string,
): Promise<ConversationPayload> {
  if (actorId === participantId)
    throw new ChatServiceError(
      400,
      "INVALID_PARTICIPANT",
      "A direct conversation requires another user.",
    );
  const [participant] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, participantId))
    .limit(1);
  if (!participant)
    throw new ChatServiceError(
      404,
      "PARTICIPANT_NOT_FOUND",
      "The selected user could not be found.",
    );
  const directKey = [actorId, participantId].sort().join(":");
  const conversationId = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(conversations)
      .values({ kind: "direct", createdBy: actorId, directKey })
      .onConflictDoNothing()
      .returning({ id: conversations.id });
    if (created) {
      await tx.insert(conversationMembers).values([
        { conversationId: created.id, userId: actorId, role: "member" },
        { conversationId: created.id, userId: participantId, role: "member" },
      ]);
      return created.id;
    }
    const [existing] = await tx
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.directKey, directKey))
      .limit(1);
    if (!existing)
      throw new Error("Direct conversation conflict could not be resolved");
    return existing.id;
  });
  const found = (await listConversations(actorId)).find(
    (item) => item.id === conversationId,
  );
  if (!found) throw new Error("Created conversation could not be loaded");
  return found;
}

export async function createGroupConversation(
  actorId: string,
  input: { title: string; participantIds: string[] },
): Promise<ConversationPayload> {
  const participantIds = [...new Set(input.participantIds)].filter(
    (id) => id !== actorId,
  );
  if (participantIds.length < 1 || participantIds.length > 49) {
    throw new ChatServiceError(
      400,
      "INVALID_PARTICIPANTS",
      "A group must contain between 2 and 50 members, including its owner.",
    );
  }
  const foundUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.id, participantIds));
  if (foundUsers.length !== participantIds.length) {
    throw new ChatServiceError(
      404,
      "PARTICIPANT_NOT_FOUND",
      "One or more selected users could not be found.",
    );
  }
  const conversationId = await db.transaction(async (tx) => {
    const [conversation] = await tx
      .insert(conversations)
      .values({ kind: "group", title: input.title.trim(), createdBy: actorId })
      .returning({ id: conversations.id });
    if (!conversation) throw new Error("Group conversation was not created");
    await tx.insert(conversationMembers).values([
      { conversationId: conversation.id, userId: actorId, role: "owner" },
      ...participantIds.map((userId) => ({
        conversationId: conversation.id,
        userId,
        role: "member" as const,
      })),
    ]);
    return conversation.id;
  });
  const found = (await listConversations(actorId)).find(
    (item) => item.id === conversationId,
  );
  if (!found) throw new Error("Created group could not be loaded");
  return found;
}

export async function listConversations(
  userId: string,
): Promise<ConversationPayload[]> {
  const rows = await db
    .select({
      id: conversations.id,
      kind: conversations.kind,
      title: conversations.title,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
    })
    .from(conversations)
    .innerJoin(
      conversationMembers,
      and(
        eq(conversationMembers.conversationId, conversations.id),
        eq(conversationMembers.userId, userId),
        isNull(conversationMembers.leftAt),
      ),
    )
    .orderBy(desc(conversations.updatedAt), desc(conversations.id))
    .limit(100);
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);
  const memberRows = await db
    .select({
      conversationId: conversationMembers.conversationId,
      id: users.id,
      displayName: users.displayName,
      role: conversationMembers.role,
    })
    .from(conversationMembers)
    .innerJoin(users, eq(users.id, conversationMembers.userId))
    .where(
      and(
        inArray(conversationMembers.conversationId, ids),
        isNull(conversationMembers.leftAt),
      ),
    )
    .orderBy(conversationMembers.joinedAt);
  const lastRows = await db
    .selectDistinctOn([messages.conversationId], {
      conversationId: messages.conversationId,
      id: messages.id,
      body: messages.body,
      imageUrl: messages.imageUrl,
      createdAt: messages.createdAt,
      senderId: users.id,
      senderDisplayName: users.displayName,
    })
    .from(messages)
    .innerJoin(users, eq(users.id, messages.senderId))
    .where(inArray(messages.conversationId, ids))
    .orderBy(
      messages.conversationId,
      desc(messages.createdAt),
      desc(messages.id),
    );
  const unreadRows = await db
    .select({ conversationId: messages.conversationId, unreadCount: count() })
    .from(messageReceipts)
    .innerJoin(messages, eq(messages.id, messageReceipts.messageId))
    .where(
      and(
        eq(messageReceipts.recipientId, userId),
        isNull(messageReceipts.readAt),
        inArray(messages.conversationId, ids),
      ),
    )
    .groupBy(messages.conversationId);
  const unreadMap = new Map(
    unreadRows.map((row) => [row.conversationId, Number(row.unreadCount)]),
  );
  const memberMap = new Map<string, ConversationPayload["members"]>();
  for (const member of memberRows) {
    const list = memberMap.get(member.conversationId) ?? [];
    list.push({
      id: member.id,
      displayName: member.displayName,
      role: member.role,
    });
    memberMap.set(member.conversationId, list);
  }
  const lastMap = new Map(
    lastRows.map((row) => [row.conversationId, toMessage(row)]),
  );
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    members: memberMap.get(row.id) ?? [],
    lastMessage: lastMap.get(row.id) ?? null,
    unreadCount: unreadMap.get(row.id) ?? 0,
  }));
}

export async function getMessageHistory(
  userId: string,
  conversationId: string,
  limit: number,
  cursor?: string,
): Promise<{
  messages: MessagePayload[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  await requireConversationMember(conversationId, userId);
  const conditions = [eq(messages.conversationId, conversationId)];
  if (cursor) {
    const point = decodeCursor(cursor);
    conditions.push(
      or(
        lt(messages.createdAt, point.createdAt),
        and(eq(messages.createdAt, point.createdAt), lt(messages.id, point.id)),
      )!,
    );
  }
  const rows = await db
    .select({
      id: messages.id,
      conversationId: messages.conversationId,
      body: messages.body,
      imageUrl: messages.imageUrl,
      createdAt: messages.createdAt,
      senderId: users.id,
      senderDisplayName: users.displayName,
    })
    .from(messages)
    .innerJoin(users, eq(users.id, messages.senderId))
    .where(and(...conditions))
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(limit + 1);
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit);
  const oldest = page.at(-1);
  return {
    messages: page.reverse().map(toMessage),
    nextCursor:
      hasMore && oldest ? encodeCursor(oldest.createdAt, oldest.id) : null,
    hasMore,
  };
}

export async function sendPersistedMessage(
  senderId: string,
  input: {
    conversationId: string;
    clientMessageId: string;
    body: string;
    imageUrl: string | null;
  },
): Promise<{
  message: MessagePayload;
  created: boolean;
  recipientIds: string[];
  unreadCounts: { userId: string; unreadCount: number }[];
}> {
  return db.transaction(async (tx) => {
    // Lock the conversation before the membership row. Group membership mutations
    // use the same lock order, avoiding a message-send/removal deadlock.
    const [conversation] = await tx
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.id, input.conversationId))
      .for("update")
      .limit(1);
    if (!conversation)
      throw new ChatServiceError(
        404,
        "CONVERSATION_NOT_FOUND",
        "The conversation could not be found.",
      );
    const [membership] = await tx
      .select({ id: conversationMembers.id })
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, input.conversationId),
          eq(conversationMembers.userId, senderId),
          isNull(conversationMembers.leftAt),
        ),
      )
      .for("update")
      .limit(1);
    if (!membership)
      throw new ChatServiceError(
        404,
        "CONVERSATION_NOT_FOUND",
        "The conversation could not be found.",
      );

    const [existing] = await tx
      .select({
        id: messages.id,
        conversationId: messages.conversationId,
        body: messages.body,
        imageUrl: messages.imageUrl,
        createdAt: messages.createdAt,
        senderId: users.id,
        senderDisplayName: users.displayName,
      })
      .from(messages)
      .innerJoin(users, eq(users.id, messages.senderId))
      .where(
        and(
          eq(messages.senderId, senderId),
          eq(messages.clientMessageId, input.clientMessageId),
        ),
      )
      .limit(1);
    if (existing) {
      if (
        existing.conversationId !== input.conversationId ||
        existing.body !== input.body ||
        existing.imageUrl !== input.imageUrl
      ) {
        throw new ChatServiceError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "This message ID was already used for different content.",
        );
      }
      const recipients = await tx
        .select({ userId: conversationMembers.userId })
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.conversationId, input.conversationId),
            isNull(conversationMembers.leftAt),
          ),
        );
      return {
        message: toMessage(existing),
        created: false,
        recipientIds: recipients.map((row) => row.userId),
        unreadCounts: [],
      };
    }

    const [inserted] = await tx
      .insert(messages)
      .values({
        conversationId: input.conversationId,
        senderId,
        clientMessageId: input.clientMessageId,
        body: input.body,
        imageUrl: input.imageUrl,
        createdAt: new Date(),
      })
      .onConflictDoNothing({
        target: [messages.senderId, messages.clientMessageId],
      })
      .returning({ id: messages.id });

    if (inserted) {
      await tx
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, input.conversationId));
    }
    const [row] = await tx
      .select({
        id: messages.id,
        conversationId: messages.conversationId,
        body: messages.body,
        imageUrl: messages.imageUrl,
        createdAt: messages.createdAt,
        senderId: users.id,
        senderDisplayName: users.displayName,
      })
      .from(messages)
      .innerJoin(users, eq(users.id, messages.senderId))
      .where(
        inserted
          ? eq(messages.id, inserted.id)
          : and(
              eq(messages.senderId, senderId),
              eq(messages.clientMessageId, input.clientMessageId),
            ),
      )
      .limit(1);
    if (!row) throw new Error("Persisted message could not be loaded");
    if (
      row.conversationId !== input.conversationId ||
      row.body !== input.body ||
      row.imageUrl !== input.imageUrl
    ) {
      throw new ChatServiceError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This message ID was already used for different content.",
      );
    }
    const recipients = await tx
      .select({ userId: conversationMembers.userId })
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, input.conversationId),
          isNull(conversationMembers.leftAt),
        ),
      );
    const recipientIds = recipients.map((recipient) => recipient.userId);
    const unreadRecipients = recipientIds.filter(
      (recipientId) => recipientId !== senderId,
    );
    if (inserted && unreadRecipients.length > 0) {
      await tx
        .insert(messageReceipts)
        .values(
          unreadRecipients.map((recipientId) => ({
            messageId: row.id,
            recipientId,
          })),
        )
        .onConflictDoNothing();
    }
    const unreadRows =
      unreadRecipients.length > 0
        ? await tx
            .select({
              userId: messageReceipts.recipientId,
              unreadCount: count(),
            })
            .from(messageReceipts)
            .innerJoin(messages, eq(messages.id, messageReceipts.messageId))
            .where(
              and(
                inArray(messageReceipts.recipientId, unreadRecipients),
                eq(messages.conversationId, input.conversationId),
                isNull(messageReceipts.readAt),
              ),
            )
            .groupBy(messageReceipts.recipientId)
        : [];
    return {
      message: toMessage(row),
      created: Boolean(inserted),
      recipientIds,
      unreadCounts: unreadRows.map((item) => ({
        userId: item.userId,
        unreadCount: Number(item.unreadCount),
      })),
    };
  });
}

export async function listActiveConversationIds(
  userId: string,
): Promise<string[]> {
  const rows = await db
    .select({ conversationId: conversationMembers.conversationId })
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.userId, userId),
        isNull(conversationMembers.leftAt),
      ),
    );
  return rows.map((row) => row.conversationId);
}
export async function isActiveConversationMember(
  userId: string,
  conversationId: string,
): Promise<boolean> {
  const [member] = await db
    .select({ id: conversationMembers.id })
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.userId, userId),
        eq(conversationMembers.conversationId, conversationId),
        isNull(conversationMembers.leftAt),
      ),
    )
    .limit(1);
  return Boolean(member);
}

export type MemberMutation =
  | { action: "add"; participantIds: string[] }
  | { action: "remove"; participantId: string }
  | { action: "transfer_owner"; participantId: string };

export async function mutateGroupMembers(
  actorId: string,
  conversationId: string,
  mutation: MemberMutation,
): Promise<ConversationPayload> {
  await db.transaction(async (tx) => {
    const [conversation] = await tx
      .select({ id: conversations.id, kind: conversations.kind })
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .for("update")
      .limit(1);
    if (!conversation)
      throw new ChatServiceError(
        404,
        "CONVERSATION_NOT_FOUND",
        "The conversation could not be found.",
      );
    if (conversation.kind !== "group")
      throw new ChatServiceError(
        409,
        "GROUP_ONLY",
        "Membership changes are available only for group conversations.",
      );
    const [actor] = await tx
      .select({ id: conversationMembers.id, role: conversationMembers.role })
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, actorId),
          isNull(conversationMembers.leftAt),
        ),
      )
      .for("update")
      .limit(1);
    if (!actor)
      throw new ChatServiceError(
        404,
        "CONVERSATION_NOT_FOUND",
        "The conversation could not be found.",
      );
    if (actor.role !== "owner")
      throw new ChatServiceError(
        403,
        "OWNER_REQUIRED",
        "Only the group owner can manage membership.",
      );

    if (mutation.action === "add") {
      const participantIds = [...new Set(mutation.participantIds)].filter(
        (id) => id !== actorId,
      );
      if (!participantIds.length || participantIds.length > 49)
        throw new ChatServiceError(
          400,
          "INVALID_PARTICIPANTS",
          "Select between 1 and 49 users to add.",
        );
      const found = await tx
        .select({ id: users.id })
        .from(users)
        .where(inArray(users.id, participantIds));
      if (found.length !== participantIds.length)
        throw new ChatServiceError(
          404,
          "PARTICIPANT_NOT_FOUND",
          "One or more selected users could not be found.",
        );
      for (const participantId of participantIds) {
        const [active] = await tx
          .select({ id: conversationMembers.id })
          .from(conversationMembers)
          .where(
            and(
              eq(conversationMembers.conversationId, conversationId),
              eq(conversationMembers.userId, participantId),
              isNull(conversationMembers.leftAt),
            ),
          )
          .limit(1);
        if (!active)
          await tx
            .insert(conversationMembers)
            .values({ conversationId, userId: participantId, role: "member" });
      }
    } else if (mutation.action === "remove") {
      if (mutation.participantId === actorId)
        throw new ChatServiceError(
          409,
          "OWNER_TRANSFER_REQUIRED",
          "Transfer ownership before leaving the group.",
        );
      const [target] = await tx
        .select({ id: conversationMembers.id, role: conversationMembers.role })
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.conversationId, conversationId),
            eq(conversationMembers.userId, mutation.participantId),
            isNull(conversationMembers.leftAt),
          ),
        )
        .for("update")
        .limit(1);
      if (!target)
        throw new ChatServiceError(
          404,
          "MEMBER_NOT_FOUND",
          "The active member could not be found.",
        );
      if (target.role === "owner")
        throw new ChatServiceError(
          409,
          "OWNER_TRANSFER_REQUIRED",
          "Transfer ownership before removing the group owner.",
        );
      await tx
        .update(conversationMembers)
        .set({ leftAt: new Date() })
        .where(eq(conversationMembers.id, target.id));
    } else {
      if (mutation.participantId === actorId)
        throw new ChatServiceError(
          400,
          "INVALID_OWNER",
          "Ownership must be transferred to another member.",
        );
      const [target] = await tx
        .select({ id: conversationMembers.id })
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.conversationId, conversationId),
            eq(conversationMembers.userId, mutation.participantId),
            isNull(conversationMembers.leftAt),
          ),
        )
        .for("update")
        .limit(1);
      if (!target)
        throw new ChatServiceError(
          404,
          "MEMBER_NOT_FOUND",
          "The new owner must be an active group member.",
        );
      await tx
        .update(conversationMembers)
        .set({ role: "member" })
        .where(eq(conversationMembers.id, actor.id));
      await tx
        .update(conversationMembers)
        .set({ role: "owner" })
        .where(eq(conversationMembers.id, target.id));
    }
  });
  const found = (await listConversations(actorId)).find(
    (item) => item.id === conversationId,
  );
  if (!found) throw new Error("Updated group could not be loaded");
  return found;
}

export async function leaveConversation(
  userId: string,
  conversationId: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [conversation] = await tx
      .select({ id: conversations.id, kind: conversations.kind })
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .for("update")
      .limit(1);
    if (!conversation)
      throw new ChatServiceError(
        404,
        "CONVERSATION_NOT_FOUND",
        "The conversation could not be found.",
      );
    if (conversation.kind !== "group")
      throw new ChatServiceError(
        409,
        "DIRECT_CONVERSATION_PERSISTENT",
        "Direct conversations remain available to both participants in this release.",
      );
    const [member] = await tx
      .select({ id: conversationMembers.id, role: conversationMembers.role })
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId),
          isNull(conversationMembers.leftAt),
        ),
      )
      .for("update")
      .limit(1);
    if (!member)
      throw new ChatServiceError(
        404,
        "CONVERSATION_NOT_FOUND",
        "The conversation could not be found.",
      );
    if (member.role === "owner")
      throw new ChatServiceError(
        409,
        "OWNER_TRANSFER_REQUIRED",
        "Transfer ownership before leaving the group.",
      );
    await tx
      .update(conversationMembers)
      .set({ leftAt: new Date() })
      .where(eq(conversationMembers.id, member.id));
  });
}

export type ReceiptPayload = {
  messageId: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  deliveredAt: string | null;
  readAt: string | null;
};

async function loadReceiptPayloads(
  recipientId: string,
  messageIds: string[],
): Promise<ReceiptPayload[]> {
  if (messageIds.length === 0) return [];
  const rows = await db
    .select({
      messageId: messageReceipts.messageId,
      conversationId: messages.conversationId,
      senderId: messages.senderId,
      recipientId: messageReceipts.recipientId,
      deliveredAt: messageReceipts.deliveredAt,
      readAt: messageReceipts.readAt,
    })
    .from(messageReceipts)
    .innerJoin(messages, eq(messages.id, messageReceipts.messageId))
    .where(
      and(
        eq(messageReceipts.recipientId, recipientId),
        inArray(messageReceipts.messageId, messageIds),
      ),
    );
  return rows.map((row) => ({
    ...row,
    deliveredAt: row.deliveredAt?.toISOString() ?? null,
    readAt: row.readAt?.toISOString() ?? null,
  }));
}

export async function recordMessagesDelivered(
  recipientId: string,
  requestedMessageIds: string[],
): Promise<{
  receipts: ReceiptPayload[];
  unreadCounts: { conversationId: string; unreadCount: number }[];
}> {
  const messageIds = [...new Set(requestedMessageIds)];
  if (messageIds.length === 0 || messageIds.length > 100) {
    throw new ChatServiceError(
      400,
      "INVALID_RECEIPT_BATCH",
      "A delivery receipt batch must contain between 1 and 100 message IDs.",
    );
  }
  return db.transaction(async (tx) => {
    const conversationRows = await tx
      .select({ conversationId: messages.conversationId })
      .from(messages)
      .where(inArray(messages.id, messageIds));
    const lockedConversationIds = [
      ...new Set(conversationRows.map((row) => row.conversationId)),
    ].sort();
    for (const conversationId of lockedConversationIds) {
      await tx
        .select({ id: conversations.id })
        .from(conversations)
        .where(eq(conversations.id, conversationId))
        .for("update")
        .limit(1);
    }
    const eligible = await tx
      .select({
        messageId: messages.id,
        conversationId: messages.conversationId,
      })
      .from(messages)
      .innerJoin(
        conversationMembers,
        and(
          eq(conversationMembers.conversationId, messages.conversationId),
          eq(conversationMembers.userId, recipientId),
          isNull(conversationMembers.leftAt),
        ),
      )
      .innerJoin(
        messageReceipts,
        and(
          eq(messageReceipts.messageId, messages.id),
          eq(messageReceipts.recipientId, recipientId),
        ),
      )
      .where(
        and(
          inArray(messages.id, messageIds),
          sql`${messages.senderId} <> ${recipientId}::uuid`,
          isNull(messageReceipts.deliveredAt),
        ),
      );
    const eligibleIds = [...new Set(eligible.map((row) => row.messageId))];
    if (eligibleIds.length === 0) {
      return { receipts: [], unreadCounts: [] };
    }
    const now = new Date();
    const updated = await tx
      .update(messageReceipts)
      .set({ deliveredAt: now })
      .where(
        and(
          eq(messageReceipts.recipientId, recipientId),
          inArray(messageReceipts.messageId, eligibleIds),
          isNull(messageReceipts.deliveredAt),
        ),
      )
      .returning({ messageId: messageReceipts.messageId });
    const updatedIds = updated.map((row) => row.messageId);
    const details = await tx
      .select({
        messageId: messageReceipts.messageId,
        conversationId: messages.conversationId,
        senderId: messages.senderId,
        recipientId: messageReceipts.recipientId,
        deliveredAt: messageReceipts.deliveredAt,
        readAt: messageReceipts.readAt,
      })
      .from(messageReceipts)
      .innerJoin(messages, eq(messages.id, messageReceipts.messageId))
      .where(
        and(
          eq(messageReceipts.recipientId, recipientId),
          inArray(messageReceipts.messageId, updatedIds),
        ),
      );
    const conversationIds = [
      ...new Set(details.map((row) => row.conversationId)),
    ];
    const unreadRows = conversationIds.length
      ? await tx
          .select({
            conversationId: messages.conversationId,
            unreadCount: count(),
          })
          .from(messageReceipts)
          .innerJoin(messages, eq(messages.id, messageReceipts.messageId))
          .where(
            and(
              eq(messageReceipts.recipientId, recipientId),
              isNull(messageReceipts.readAt),
              inArray(messages.conversationId, conversationIds),
            ),
          )
          .groupBy(messages.conversationId)
      : [];
    return {
      receipts: details.map((row) => ({
        messageId: row.messageId,
        conversationId: row.conversationId,
        senderId: row.senderId,
        recipientId: row.recipientId,
        deliveredAt: row.deliveredAt?.toISOString() ?? null,
        readAt: row.readAt?.toISOString() ?? null,
      })),
      unreadCounts: unreadRows.map((row) => ({
        conversationId: row.conversationId,
        unreadCount: Number(row.unreadCount),
      })),
    };
  });
}

export async function markConversationRead(
  recipientId: string,
  conversationId: string,
  lastReadMessageId: string,
): Promise<{
  receipts: ReceiptPayload[];
  unreadCount: number;
}> {
  return db.transaction(async (tx) => {
    const [conversation] = await tx
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .for("update")
      .limit(1);
    if (!conversation) {
      throw new ChatServiceError(
        404,
        "CONVERSATION_NOT_FOUND",
        "The conversation could not be found.",
      );
    }
    const [member] = await tx
      .select({ id: conversationMembers.id })
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, recipientId),
          isNull(conversationMembers.leftAt),
        ),
      )
      .for("update")
      .limit(1);
    if (!member) {
      throw new ChatServiceError(
        404,
        "CONVERSATION_NOT_FOUND",
        "The conversation could not be found.",
      );
    }
    const [lastRead] = await tx
      .select({ id: messages.id, createdAt: messages.createdAt })
      .from(messages)
      .where(
        and(
          eq(messages.id, lastReadMessageId),
          eq(messages.conversationId, conversationId),
        ),
      )
      .limit(1);
    if (!lastRead) {
      throw new ChatServiceError(
        404,
        "MESSAGE_NOT_FOUND",
        "The selected message could not be found in this conversation.",
      );
    }
    const now = new Date();
    const throughMessageIds = tx
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          or(
            lt(messages.createdAt, lastRead.createdAt),
            and(
              eq(messages.createdAt, lastRead.createdAt),
              lte(messages.id, lastRead.id),
            ),
          ),
        ),
      );
    const updated = await tx
      .update(messageReceipts)
      .set({
        deliveredAt: sql`coalesce(${messageReceipts.deliveredAt}, now())`,
        readAt: now,
      })
      .where(
        and(
          eq(messageReceipts.recipientId, recipientId),
          isNull(messageReceipts.readAt),
          inArray(messageReceipts.messageId, throughMessageIds),
        ),
      )
      .returning({ messageId: messageReceipts.messageId });
    const updatedIds = updated.map((row) => row.messageId);
    const receiptRows =
      updatedIds.length > 0
        ? await tx
            .select({
              messageId: messageReceipts.messageId,
              conversationId: messages.conversationId,
              senderId: messages.senderId,
              recipientId: messageReceipts.recipientId,
              deliveredAt: messageReceipts.deliveredAt,
              readAt: messageReceipts.readAt,
            })
            .from(messageReceipts)
            .innerJoin(messages, eq(messages.id, messageReceipts.messageId))
            .where(
              and(
                eq(messageReceipts.recipientId, recipientId),
                inArray(messageReceipts.messageId, updatedIds),
              ),
            )
        : [];
    const [unread] = await tx
      .select({ unreadCount: count() })
      .from(messageReceipts)
      .innerJoin(messages, eq(messages.id, messageReceipts.messageId))
      .where(
        and(
          eq(messageReceipts.recipientId, recipientId),
          eq(messages.conversationId, conversationId),
          isNull(messageReceipts.readAt),
        ),
      );
    return {
      receipts: receiptRows.map((row) => ({
        messageId: row.messageId,
        conversationId: row.conversationId,
        senderId: row.senderId,
        recipientId: row.recipientId,
        deliveredAt: row.deliveredAt?.toISOString() ?? null,
        readAt: row.readAt?.toISOString() ?? null,
      })),
      unreadCount: Number(unread?.unreadCount ?? 0),
    };
  });
}

export async function getConversationUnreadCount(
  userId: string,
  conversationId: string,
): Promise<number> {
  const [result] = await db
    .select({ unreadCount: count() })
    .from(messageReceipts)
    .innerJoin(messages, eq(messages.id, messageReceipts.messageId))
    .where(
      and(
        eq(messageReceipts.recipientId, userId),
        eq(messages.conversationId, conversationId),
        isNull(messageReceipts.readAt),
      ),
    );
  return Number(result?.unreadCount ?? 0);
}

export async function listActiveConversationMemberIds(
  conversationId: string,
): Promise<string[]> {
  const rows = await db
    .select({ userId: conversationMembers.userId })
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.conversationId, conversationId),
        isNull(conversationMembers.leftAt),
      ),
    );
  return rows.map((row) => row.userId);
}

export async function listPresencePeerIds(userId: string): Promise<string[]> {
  const memberships = await db
    .select({ conversationId: conversationMembers.conversationId })
    .from(conversationMembers)
    .where(
      and(
        eq(conversationMembers.userId, userId),
        isNull(conversationMembers.leftAt),
      ),
    );
  if (memberships.length === 0) return [];
  const rows = await db
    .selectDistinct({ userId: conversationMembers.userId })
    .from(conversationMembers)
    .where(
      and(
        inArray(
          conversationMembers.conversationId,
          memberships.map((row) => row.conversationId),
        ),
        isNull(conversationMembers.leftAt),
        sql`${conversationMembers.userId} <> ${userId}::uuid`,
      ),
    );
  return rows.map((row) => row.userId);
}
