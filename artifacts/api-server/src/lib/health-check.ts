import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { getStripe, isStripeConfigured } from "./billing/stripe";

export type HealthStatus = {
  status: "ok" | "degraded" | "error";
  checks: {
    database: "ok" | "error";
    stripe: "ok" | "skipped" | "error";
  };
};

export async function runHealthChecks(): Promise<HealthStatus> {
  const checks: HealthStatus["checks"] = {
    database: "error",
    stripe: isStripeConfigured() ? "error" : "skipped",
  };

  try {
    await db.execute(sql`SELECT 1`);
    checks.database = "ok";
  } catch {
    checks.database = "error";
  }

  if (isStripeConfigured()) {
    try {
      const stripe = getStripe();
      if (stripe) {
        await stripe.prices.retrieve(process.env.STRIPE_PRICE_ID!.trim());
        checks.stripe = "ok";
      }
    } catch {
      checks.stripe = "error";
    }
  }

  const status =
    checks.database === "error"
      ? "error"
      : checks.stripe === "error"
        ? "degraded"
        : "ok";

  return { status, checks };
}
