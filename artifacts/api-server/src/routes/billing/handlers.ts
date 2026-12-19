import type { Request, Response } from "express";
import Stripe from "stripe";
import { getAuthContext } from "../../lib/auth-context";
import { getBillingSnapshot } from "../../lib/billing/usage";
import {
  createCheckoutSession,
  createPortalSession,
  getPlanPricing,
  getStripe,
  getUserEmail,
  handleStripeWebhookEvent,
  isStripeConfigured,
} from "../../lib/billing/stripe";
import { logger } from "../../lib/logger";

export async function billingCheckoutHandler(req: Request, res: Response): Promise<void> {
  const auth = getAuthContext(req);
  if (!auth.userId) {
    res.status(401).json({
      error: "Sign in with your email before upgrading.",
      code: "sign_in_required",
    });
    return;
  }

  if (!isStripeConfigured()) {
    res.status(503).json({
      error: "Billing is not configured on this server yet.",
      code: "billing_unavailable",
    });
    return;
  }

  try {
    const email = await getUserEmail(auth.userId);
    if (!email) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    const url = await createCheckoutSession(auth.userId, email);
    res.json({ url });
  } catch (err) {
    logger.warn({ err }, "checkout session failed");
    res.status(502).json({
      error: err instanceof Error ? err.message : "Could not start checkout.",
    });
  }
}

export async function billingPortalHandler(req: Request, res: Response): Promise<void> {
  const auth = getAuthContext(req);
  if (!auth.userId) {
    res.status(401).json({
      error: "Sign in to manage your subscription.",
      code: "sign_in_required",
    });
    return;
  }

  if (!isStripeConfigured()) {
    res.status(503).json({
      error: "Billing is not configured on this server yet.",
      code: "billing_unavailable",
    });
    return;
  }

  try {
    const url = await createPortalSession(auth.userId);
    res.json({ url });
  } catch (err) {
    logger.warn({ err }, "billing portal failed");
    res.status(502).json({
      error: err instanceof Error ? err.message : "Could not open billing portal.",
    });
  }
}

export async function billingUsageHandler(req: Request, res: Response): Promise<void> {
  const auth = getAuthContext(req);
  const [billing, pricing] = await Promise.all([
    getBillingSnapshot(auth),
    getPlanPricing(),
  ]);
  res.json({
    plan: billing.plan,
    isPremium: billing.isPremium,
    usage: billing.usage,
    billingConfigured: isStripeConfigured(),
    pricing,
  });
}

export async function billingPlanHandler(_req: Request, res: Response): Promise<void> {
  const pricing = await getPlanPricing();
  res.json(pricing);
}

export async function stripeWebhookHandler(req: Request, res: Response): Promise<void> {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) {
    res.status(503).json({ error: "Webhook not configured." });
    return;
  }

  const signature = req.headers["stripe-signature"];
  if (!signature || typeof signature !== "string") {
    res.status(400).json({ error: "Missing Stripe signature." });
    return;
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body as Buffer, signature, secret);
  } catch (err) {
    logger.warn({ err }, "stripe webhook signature verification failed");
    res.status(400).json({ error: "Invalid webhook signature." });
    return;
  }

  try {
    await handleStripeWebhookEvent(event);
    res.json({ received: true });
  } catch (err) {
    logger.error({ err, eventType: event.type }, "stripe webhook handler failed");
    res.status(500).json({ error: "Webhook handler failed." });
  }
}
