import type { AuthContext } from "../auth-context";

export type PlanId = "free" | "premium";

export type UsageSnapshot = {
  aiMessagesUsed: number;
  aiMessagesLimit: number;
  ttsUsed: number;
  ttsLimit: number;
  resetsAt: string;
};

export type BillingSnapshot = {
  plan: PlanId;
  isPremium: boolean;
  usage: UsageSnapshot | null;
};

export function subjectKey(auth: AuthContext): string {
  return auth.userId ? `user:${auth.userId}` : `anon:${auth.anonymousId}`;
}

export function numEnv(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function freeAiMessageLimit(): number {
  return numEnv("FREE_TIER_AI_MESSAGES_PER_DAY", 10);
}

export function freeTtsLimit(): number {
  return numEnv("FREE_TIER_TTS_PER_DAY", 10);
}

export function usageLimitsDisabled(): boolean {
  return (
    process.env.DISABLE_USAGE_LIMITS === "1" ||
    process.env.DISABLE_USAGE_LIMITS === "true" ||
    process.env.BILLING_DEV_PREMIUM === "1" ||
    process.env.BILLING_DEV_PREMIUM === "true"
  );
}

export function endOfUtcDayIso(): string {
  const now = new Date();
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  return end.toISOString();
}

export function utcDayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export class UsageLimitError extends Error {
  readonly status = 402;
  readonly code = "usage_limit_exceeded";
  readonly limitType: "ai_messages" | "tts";

  constructor(limitType: "ai_messages" | "tts", message: string) {
    super(message);
    this.name = "UsageLimitError";
    this.limitType = limitType;
  }
}

export function hasCustomApiKeyHeader(headerValue: unknown): boolean {
  return typeof headerValue === "string" && headerValue.trim().length >= 10;
}
