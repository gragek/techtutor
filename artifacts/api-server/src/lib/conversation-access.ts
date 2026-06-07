import { and, eq, isNull, or } from "drizzle-orm";
import { db, conversations, type Conversation } from "@workspace/db";
import type { AuthContext } from "./auth-context";

export function ownershipCondition(auth: AuthContext) {
  if (auth.userId != null) {
    return eq(conversations.userId, auth.userId);
  }
  return and(
    isNull(conversations.userId),
    or(
      eq(conversations.anonymousId, auth.anonymousId),
      isNull(conversations.anonymousId),
    ),
  );
}

export async function getOwnedConversation(
  auth: AuthContext,
  conversationId: number,
): Promise<Conversation | null> {
  const [row] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), ownershipCondition(auth)));
  return row ?? null;
}

export function newConversationValues(auth: AuthContext, title: string) {
  if (auth.userId != null) {
    return { title, userId: auth.userId, anonymousId: null };
  }
  return { title, userId: null, anonymousId: auth.anonymousId };
}
