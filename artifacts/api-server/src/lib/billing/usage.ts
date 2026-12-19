import { and, eq, sql } from "drizzle-orm";
import { db, subscriptions, usageCounters } from "@workspace/db";
import type { AuthContext } from "../auth-context";
import {
  endOfUtcDayIso,
  freeAiMessageLimit,
  freeTtsLimit,
  subjectKey,
  utcDayKey,
  type BillingSnapshot,
  type PlanId,
  UsageLimitError,
  usageLimitsDisabled,
} from "./entitlements";

export async function getUserSubscription(userId: number) {
  const [row] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);
  return row ?? null;
}

export function isPremiumSubscription(row: {
  plan: string;
  status: string;
  currentPeriodEnd: Date | null;
} | null): boolean {
  if (!row) return false;
  if (row.plan !== "premium") return false;
  if (row.status !== "active" && row.status !== "trialing") return false;
  if (row.currentPeriodEnd && row.currentPeriodEnd < new Date()) return false;
  return true;
}

async function getUsageCounts(key: string, period: string) {
  const [row] = await db
    .select()
    .from(usageCounters)
    .where(and(eq(usageCounters.subjectKey, key), eq(usageCounters.periodKey, period)))
    .limit(1);
  return {
    aiMessages: row?.aiMessages ?? 0,
    ttsRequests: row?.ttsRequests ?? 0,
  };
}

export async function getBillingSnapshot(auth: AuthContext): Promise<BillingSnapshot> {
  if (usageLimitsDisabled()) {
    return { plan: "premium", isPremium: true, usage: null };
  }

  if (auth.userId) {
    const sub = await getUserSubscription(auth.userId);
    if (isPremiumSubscription(sub)) {
      return { plan: "premium", isPremium: true, usage: null };
    }
  }

  const key = subjectKey(auth);
  const period = utcDayKey();
  const counts = await getUsageCounts(key, period);

  return {
    plan: "free" satisfies PlanId,
    isPremium: false,
    usage: {
      aiMessagesUsed: counts.aiMessages,
      aiMessagesLimit: freeAiMessageLimit(),
      ttsUsed: counts.ttsRequests,
      ttsLimit: freeTtsLimit(),
      resetsAt: endOfUtcDayIso(),
    },
  };
}

async function incrementCounter(
  key: string,
  period: string,
  field: "aiMessages" | "ttsRequests",
): Promise<void> {
  if (field === "aiMessages") {
    await db
      .insert(usageCounters)
      .values({ subjectKey: key, periodKey: period, aiMessages: 1, ttsRequests: 0 })
      .onConflictDoUpdate({
        target: [usageCounters.subjectKey, usageCounters.periodKey],
        set: {
          aiMessages: sql`${usageCounters.aiMessages} + 1`,
          updatedAt: new Date(),
        },
      });
    return;
  }

  await db
    .insert(usageCounters)
    .values({ subjectKey: key, periodKey: period, aiMessages: 0, ttsRequests: 1 })
    .onConflictDoUpdate({
      target: [usageCounters.subjectKey, usageCounters.periodKey],
      set: {
        ttsRequests: sql`${usageCounters.ttsRequests} + 1`,
        updatedAt: new Date(),
      },
    });
}

export async function assertAiMessageAllowed(auth: AuthContext): Promise<void> {
  const snapshot = await getBillingSnapshot(auth);
  if (snapshot.isPremium || !snapshot.usage) return;

  if (snapshot.usage.aiMessagesUsed >= snapshot.usage.aiMessagesLimit) {
    throw new UsageLimitError(
      "ai_messages",
      `You've used all ${snapshot.usage.aiMessagesLimit} free questions for today. Upgrade to TechTutor Plus for unlimited help.`,
    );
  }
}

export async function assertTtsAllowed(auth: AuthContext): Promise<void> {
  const snapshot = await getBillingSnapshot(auth);
  if (snapshot.isPremium || !snapshot.usage) return;

  if (snapshot.usage.ttsUsed >= snapshot.usage.ttsLimit) {
    throw new UsageLimitError(
      "tts",
      `You've used all ${snapshot.usage.ttsLimit} free read-aloud requests for today. Upgrade to TechTutor Plus for unlimited voice answers.`,
    );
  }
}

export async function recordAiMessageUsage(auth: AuthContext): Promise<void> {
  if (usageLimitsDisabled()) return;
  const snapshot = await getBillingSnapshot(auth);
  if (snapshot.isPremium) return;
  await incrementCounter(subjectKey(auth), utcDayKey(), "aiMessages");
}

export async function recordTtsUsage(auth: AuthContext): Promise<void> {
  if (usageLimitsDisabled()) return;
  const snapshot = await getBillingSnapshot(auth);
  if (snapshot.isPremium) return;
  await incrementCounter(subjectKey(auth), utcDayKey(), "ttsRequests");
}

export async function upsertSubscriptionForUser(params: {
  userId: number;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  status: string;
  plan: PlanId;
  currentPeriodEnd?: Date | null;
}) {
  const now = new Date();
  const [existing] = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(eq(subscriptions.userId, params.userId))
    .limit(1);

  if (existing) {
    await db
      .update(subscriptions)
      .set({
        stripeCustomerId: params.stripeCustomerId ?? undefined,
        stripeSubscriptionId: params.stripeSubscriptionId ?? undefined,
        status: params.status,
        plan: params.plan,
        currentPeriodEnd: params.currentPeriodEnd ?? null,
        updatedAt: now,
      })
      .where(eq(subscriptions.userId, params.userId));
    return;
  }

  await db.insert(subscriptions).values({
    userId: params.userId,
    stripeCustomerId: params.stripeCustomerId ?? null,
    stripeSubscriptionId: params.stripeSubscriptionId ?? null,
    status: params.status,
    plan: params.plan,
    currentPeriodEnd: params.currentPeriodEnd ?? null,
    updatedAt: now,
  });
}
