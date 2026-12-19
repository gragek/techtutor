import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db, subscriptions, users } from "@workspace/db";
import { getUserSubscription, upsertSubscriptionForUser } from "./usage";
import { logger } from "../logger";

let stripeClient: Stripe | null | undefined;

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim() && process.env.STRIPE_PRICE_ID?.trim());
}

export function getStripe(): Stripe | null {
  if (stripeClient !== undefined) return stripeClient;
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    stripeClient = null;
    return stripeClient;
  }
  stripeClient = new Stripe(key);
  return stripeClient;
}

function appBaseUrl(): string {
  const fromEnv = process.env.APP_PUBLIC_URL?.trim() || process.env.CORS_ORIGIN?.split(",")[0]?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  return "http://localhost:5000";
}

export type PlanPricing = {
  configured: boolean;
  name: string;
  amount: number | null;
  currency: string | null;
  interval: string | null;
  formatted: string | null;
};

export async function getPlanPricing(): Promise<PlanPricing> {
  const fallback: PlanPricing = {
    configured: false,
    name: "TechTutor Plus",
    amount: null,
    currency: null,
    interval: null,
    formatted: null,
  };

  const stripe = getStripe();
  const priceId = process.env.STRIPE_PRICE_ID?.trim();
  if (!stripe || !priceId) return fallback;

  try {
    const price = await stripe.prices.retrieve(priceId, { expand: ["product"] });
    const amount = price.unit_amount;
    const currency = price.currency?.toUpperCase() ?? null;
    const interval = price.recurring?.interval ?? null;
    const product = price.product;
    const name =
      typeof product === "object" && product && "name" in product && product.name
        ? String(product.name)
        : "TechTutor Plus";

    let formatted: string | null = null;
    if (amount != null && currency) {
      formatted = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
      }).format(amount / 100);
      if (interval) formatted += ` / ${interval}`;
    }

    return {
      configured: true,
      name,
      amount,
      currency,
      interval,
      formatted,
    };
  } catch (err) {
    logger.warn({ err }, "Could not fetch Stripe price");
    return { ...fallback, configured: true };
  }
}

export async function createCheckoutSession(userId: number, email: string): Promise<string> {
  const stripe = getStripe();
  if (!stripe) {
    throw new Error("Billing is not configured on this server.");
  }

  const priceId = process.env.STRIPE_PRICE_ID?.trim();
  if (!priceId) {
    throw new Error("Billing is not configured on this server.");
  }

  let sub = await getUserSubscription(userId);
  let customerId = sub?.stripeCustomerId ?? null;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email,
      metadata: { userId: String(userId) },
    });
    customerId = customer.id;
    await upsertSubscriptionForUser({
      userId,
      stripeCustomerId: customerId,
      status: "free",
      plan: "free",
    });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appBaseUrl()}/settings?billing=success`,
    cancel_url: `${appBaseUrl()}/settings?billing=cancel`,
    client_reference_id: String(userId),
    subscription_data: {
      metadata: { userId: String(userId) },
    },
  });

  if (!session.url) {
    throw new Error("Could not start checkout.");
  }
  return session.url;
}

export async function createPortalSession(userId: number): Promise<string> {
  const stripe = getStripe();
  if (!stripe) {
    throw new Error("Billing is not configured on this server.");
  }

  const sub = await getUserSubscription(userId);
  if (!sub?.stripeCustomerId) {
    throw new Error("No billing account found. Subscribe first.");
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripeCustomerId,
    return_url: `${appBaseUrl()}/settings`,
  });

  return session.url;
}

async function resolveUserIdFromStripe(params: {
  metadataUserId?: string | null;
  customerId?: string | null;
  clientReferenceId?: string | null;
}): Promise<number | null> {
  if (params.metadataUserId && /^\d+$/.test(params.metadataUserId)) {
    return Number(params.metadataUserId);
  }
  if (params.clientReferenceId && /^\d+$/.test(params.clientReferenceId)) {
    return Number(params.clientReferenceId);
  }
  if (params.customerId) {
    const [row] = await db
      .select({ userId: subscriptions.userId })
      .from(subscriptions)
      .where(eq(subscriptions.stripeCustomerId, params.customerId))
      .limit(1);
    if (row) return row.userId;
  }
  return null;
}

export async function handleStripeWebhookEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = await resolveUserIdFromStripe({
        metadataUserId: session.metadata?.userId,
        customerId: typeof session.customer === "string" ? session.customer : session.customer?.id,
        clientReferenceId: session.client_reference_id,
      });
      if (!userId) {
        logger.warn({ sessionId: session.id }, "checkout.session.completed without resolvable user");
        return;
      }
      await upsertSubscriptionForUser({
        userId,
        stripeCustomerId:
          typeof session.customer === "string" ? session.customer : session.customer?.id ?? null,
        stripeSubscriptionId:
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id ?? null,
        status: "active",
        plan: "premium",
      });
      return;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const userId = await resolveUserIdFromStripe({
        metadataUserId: subscription.metadata?.userId,
        customerId:
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer?.id,
      });
      if (!userId) {
        logger.warn({ subscriptionId: subscription.id }, "subscription event without resolvable user");
        return;
      }

      const active = subscription.status === "active" || subscription.status === "trialing";
      const periodEndSeconds = (
        subscription as Stripe.Subscription & { current_period_end?: number }
      ).current_period_end;
      const periodEnd = periodEndSeconds
        ? new Date(periodEndSeconds * 1000)
        : null;

      await upsertSubscriptionForUser({
        userId,
        stripeCustomerId:
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer?.id ?? null,
        stripeSubscriptionId: subscription.id,
        status: subscription.status,
        plan: active ? "premium" : "free",
        currentPeriodEnd: periodEnd,
      });
      return;
    }
    default:
      return;
  }
}

export async function getUserEmail(userId: number): Promise<string | null> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return user?.email ?? null;
}
