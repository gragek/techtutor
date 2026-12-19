import { eq, asc, inArray } from "drizzle-orm";
import {
  db,
  users,
  authCodes,
  conversations,
  messages,
  subscriptions,
  usageCounters,
} from "@workspace/db";
import { getBillingSnapshot } from "./billing/usage";
import { subjectKey } from "./billing/entitlements";
import type { AuthContext } from "./auth-context";

export async function exportUserData(userId: number) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return null;

  const auth: AuthContext = { userId, anonymousId: "" };
  const billing = await getBillingSnapshot(auth);

  const convs = await db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(asc(conversations.createdAt));

  const convIds = convs.map((c) => c.id);
  const allMessages =
    convIds.length > 0
      ? await db
          .select()
          .from(messages)
          .where(inArray(messages.conversationId, convIds))
          .orderBy(asc(messages.createdAt))
      : [];

  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  const msgsByConv = new Map<number, typeof allMessages>();
  for (const m of allMessages) {
    const list = msgsByConv.get(m.conversationId) ?? [];
    list.push(m);
    msgsByConv.set(m.conversationId, list);
  }

  return {
    exportedAt: new Date().toISOString(),
    user: { id: user.id, email: user.email, createdAt: user.createdAt },
    billing: {
      plan: billing.plan,
      isPremium: billing.isPremium,
      usage: billing.usage,
      subscription: sub
        ? {
            status: sub.status,
            plan: sub.plan,
            currentPeriodEnd: sub.currentPeriodEnd,
          }
        : null,
    },
    conversations: convs.map((c) => ({
      id: c.id,
      title: c.title,
      summary: c.summary,
      createdAt: c.createdAt,
      messages: (msgsByConv.get(c.id) ?? []).map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
        userFeedback: m.userFeedback,
      })),
    })),
  };
}

export async function deleteUserAccount(userId: number): Promise<boolean> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return false;

  const key = subjectKey({ userId, anonymousId: "" });
  await db.delete(usageCounters).where(eq(usageCounters.subjectKey, key));
  await db.delete(authCodes).where(eq(authCodes.email, user.email));
  await db.delete(users).where(eq(users.id, userId));
  return true;
}
