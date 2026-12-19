import { and, eq, isNull } from "drizzle-orm";
import { db, users } from "@nexus/db";

export type PublicUser = {
  id: string;
  email: string;
  displayName: string;
  role: "user" | "admin";
};

type ClerkEmailAddress = {
  id: string;
  emailAddress: string;
  verification?: { status?: string | null } | null;
};

export type ClerkUserRecord = {
  id: string;
  primaryEmailAddressId: string | null;
  emailAddresses: ClerkEmailAddress[];
  firstName: string | null;
  lastName: string | null;
  username?: string | null;
};

function publicUser(user: PublicUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  };
}

/**
 * Link a Clerk identity to the existing Nexus UUID user record. The primary
 * email must be verified before it can claim an existing account.
 */
export async function syncClerkUser(
  clerkUser: ClerkUserRecord,
): Promise<PublicUser> {
  const primary = clerkUser.emailAddresses.find(
    (address) => address.id === clerkUser.primaryEmailAddressId,
  );
  if (!primary || primary.verification?.status !== "verified") {
    throw new Error("A verified primary email is required to use Nexus.");
  }

  const email = primary.emailAddress.trim().toLowerCase();
  if (!email)
    throw new Error("A verified primary email is required to use Nexus.");

  const [linked] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    })
    .from(users)
    .where(eq(users.clerkUserId, clerkUser.id))
    .limit(1);

  if (linked) {
    if (linked.email !== email) {
      const [updated] = await db
        .update(users)
        .set({ email, updatedAt: new Date() })
        .where(eq(users.id, linked.id))
        .returning({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          role: users.role,
        });
      if (!updated) throw new Error("Nexus user mapping could not be updated.");
      return publicUser(updated);
    }
    return publicUser(linked);
  }

  const [existing] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
      clerkUserId: users.clerkUserId,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    if (existing.clerkUserId && existing.clerkUserId !== clerkUser.id) {
      throw new Error("This email is already linked to another identity.");
    }
    const [linkedExisting] = await db
      .update(users)
      .set({ clerkUserId: clerkUser.id, updatedAt: new Date() })
      .where(and(eq(users.id, existing.id), isNull(users.clerkUserId)))
      .returning({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
      });
    if (linkedExisting) return publicUser(linkedExisting);

    // A concurrent identity may have claimed the row. Never overwrite a
    // mapping belonging to a different Clerk account.
    const [claimed] = await db
      .select({ clerkUserId: users.clerkUserId })
      .from(users)
      .where(eq(users.id, existing.id))
      .limit(1);
    if (claimed?.clerkUserId === clerkUser.id) return publicUser(existing);
    throw new Error("This email is already linked to another identity.");
  }

  const displayName =
    [clerkUser.firstName, clerkUser.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    clerkUser.username ||
    email.split("@")[0] ||
    "Nexus user";

  try {
    const [created] = await db
      .insert(users)
      .values({ email, clerkUserId: clerkUser.id, displayName })
      .onConflictDoNothing()
      .returning({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
      });
    if (created) return publicUser(created);
  } catch {
    // Re-read below to handle a concurrent first request for this identity.
  }

  const [concurrent] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    })
    .from(users)
    .where(eq(users.clerkUserId, clerkUser.id))
    .limit(1);
  if (concurrent) return publicUser(concurrent);
  throw new Error("Nexus user mapping could not be created.");
}
