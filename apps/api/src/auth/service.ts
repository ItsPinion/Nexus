import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, passwordResetTokens, sessions, users } from "@nexus/db";
import {
  ACCESS_TOKEN_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
  createOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  verifyPassword,
} from "./crypto.js";

export type PublicUser = {
  id: string;
  email: string;
  displayName: string;
  role: "user" | "admin";
};

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
};

export type SessionCredentials = TokenPair & { user: PublicUser };

function toPublicUser(user: {
  id: string;
  email: string;
  displayName: string;
  role: "user" | "admin";
}): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  };
}

const dummyPasswordHash = hashPassword(randomBytes(32).toString("hex"));

export async function registerUser(input: {
  displayName: string;
  email: string;
  password: string;
}): Promise<PublicUser | null> {
  const passwordHash = await hashPassword(input.password);
  const rows = await db
    .insert(users)
    .values({
      displayName: input.displayName,
      email: input.email,
      passwordHash,
      role: "user",
    })
    .onConflictDoNothing({ target: users.email })
    .returning({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    });
  const created = rows[0];
  return created ? toPublicUser(created) : null;
}

export async function verifyCredentials(
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const hash = user?.passwordHash ?? (await dummyPasswordHash);
  const valid = await verifyPassword(password, hash);
  if (!user || !valid) return null;
  return toPublicUser(user);
}

function buildTokens(now: Date): TokenPair {
  return {
    accessToken: createOpaqueToken(),
    refreshToken: createOpaqueToken(),
    accessExpiresAt: new Date(
      now.getTime() + ACCESS_TOKEN_TTL_MS,
    ).toISOString(),
  };
}

export async function createSessionForUser(
  user: PublicUser,
): Promise<SessionCredentials> {
  const now = new Date();
  const tokens = buildTokens(now);
  await db.insert(sessions).values({
    familyId: randomUUID(),
    userId: user.id,
    accessTokenHash: hashOpaqueToken(tokens.accessToken),
    refreshTokenHash: hashOpaqueToken(tokens.refreshToken),
    accessExpiresAt: new Date(now.getTime() + ACCESS_TOKEN_TTL_MS),
    refreshExpiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
  });
  return { ...tokens, user };
}

export async function authenticateAccessToken(
  token: string,
): Promise<{ user: PublicUser; sessionFamilyId: string } | null> {
  if (!token || token.length > 256) return null;
  const now = new Date();
  const [record] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
      familyId: sessions.familyId,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.accessTokenHash, hashOpaqueToken(token)),
        isNull(sessions.rotatedAt),
        isNull(sessions.revokedAt),
        gt(sessions.accessExpiresAt, now),
      ),
    )
    .limit(1);
  if (!record) return null;
  return {
    user: toPublicUser(record),
    sessionFamilyId: record.familyId,
  };
}

type RefreshResult =
  | { kind: "success"; credentials: SessionCredentials }
  | { kind: "invalid" | "expired" | "replayed" };

export async function rotateRefreshToken(
  token: string,
): Promise<RefreshResult> {
  if (!token || token.length > 256) return { kind: "invalid" };
  const now = new Date();
  const tokenHash = hashOpaqueToken(token);

  return db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(sessions)
      .where(eq(sessions.refreshTokenHash, tokenHash))
      .for("update")
      .limit(1);

    if (!session || session.revokedAt) return { kind: "invalid" };

    if (session.rotatedAt) {
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(
          and(
            eq(sessions.familyId, session.familyId),
            isNull(sessions.revokedAt),
          ),
        );
      return { kind: "replayed" };
    }

    if (session.refreshExpiresAt <= now) {
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(
          and(
            eq(sessions.familyId, session.familyId),
            isNull(sessions.revokedAt),
          ),
        );
      return { kind: "expired" };
    }

    const [rotated] = await tx
      .update(sessions)
      .set({ rotatedAt: now })
      .where(
        and(
          eq(sessions.id, session.id),
          isNull(sessions.rotatedAt),
          isNull(sessions.revokedAt),
        ),
      )
      .returning({ id: sessions.id });
    if (!rotated) {
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(
          and(
            eq(sessions.familyId, session.familyId),
            isNull(sessions.revokedAt),
          ),
        );
      return { kind: "replayed" };
    }

    const [user] = await tx
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);
    if (!user) {
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(
          and(
            eq(sessions.familyId, session.familyId),
            isNull(sessions.revokedAt),
          ),
        );
      return { kind: "invalid" };
    }

    const tokens = buildTokens(now);
    await tx.insert(sessions).values({
      familyId: session.familyId,
      userId: session.userId,
      accessTokenHash: hashOpaqueToken(tokens.accessToken),
      refreshTokenHash: hashOpaqueToken(tokens.refreshToken),
      accessExpiresAt: new Date(now.getTime() + ACCESS_TOKEN_TTL_MS),
      refreshExpiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
    });

    return {
      kind: "success",
      credentials: { ...tokens, user: toPublicUser(user) },
    };
  });
}

export async function revokeRefreshSession(token: string): Promise<void> {
  if (!token || token.length > 256) return;
  const tokenHash = hashOpaqueToken(token);
  const [session] = await db
    .select({ familyId: sessions.familyId })
    .from(sessions)
    .where(eq(sessions.refreshTokenHash, tokenHash))
    .limit(1);
  if (!session) return;

  await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(
      and(eq(sessions.familyId, session.familyId), isNull(sessions.revokedAt)),
    );
}

export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

export async function createPasswordResetToken(
  email: string,
): Promise<string | null> {
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (!user) return null;

  const token = createOpaqueToken();
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.userId, user.id));
    await tx.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash: hashOpaqueToken(token),
      expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
    });
  });
  return token;
}

export async function resetPasswordWithToken(
  token: string,
  password: string,
): Promise<boolean> {
  if (!token || token.length > 256) return false;
  const passwordHash = await hashPassword(password);
  const now = new Date();
  return db.transaction(async (tx) => {
    const [record] = await tx
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, hashOpaqueToken(token)),
          gt(passwordResetTokens.expiresAt, now),
          isNull(passwordResetTokens.usedAt),
        ),
      )
      .for("update")
      .limit(1);
    if (!record) return false;

    const [consumed] = await tx
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(
        and(
          eq(passwordResetTokens.id, record.id),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now),
        ),
      )
      .returning({ id: passwordResetTokens.id });
    if (!consumed) return false;

    await tx
      .update(users)
      .set({ passwordHash, updatedAt: now })
      .where(eq(users.id, record.userId));
    await tx
      .update(sessions)
      .set({ revokedAt: now })
      .where(
        and(eq(sessions.userId, record.userId), isNull(sessions.revokedAt)),
      );
    await tx
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.userId, record.userId));
    return true;
  });
}
