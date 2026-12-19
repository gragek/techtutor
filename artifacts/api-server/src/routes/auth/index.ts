import { Router, type IRouter } from "express";
import { eq, and, isNull, desc } from "drizzle-orm";
import { db, users, authCodes, conversations } from "@workspace/db";
import {
  RequestAuthCodeBody,
  VerifyAuthCodeBody,
} from "@workspace/api-zod";
import { getAuthContext } from "../../lib/auth-context";
import {
  generateOtp,
  hashOtp,
  otpExpiresAt,
  verifyOtpHash,
} from "../../lib/session";
import { clearSessionCookie, setSessionCookie } from "../../middleware/auth";
import { authCodeLimiter } from "../../middleware/rate-limit";
import { sendSignInCodeEmail } from "../../lib/send-email";
import { getBillingSnapshot } from "../../lib/billing/usage";
import { companyName, developerFeaturesEnabled, supportEmail } from "../../lib/config";
import { deleteUserAccount, exportUserData } from "../../lib/account-lifecycle";

const router: IRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get("/auth/me", async (req, res): Promise<void> => {
  const auth = getAuthContext(req);
  const billing = await getBillingSnapshot(auth);

  if (!auth.userId) {
    res.json({
      user: null,
      plan: billing.plan,
      isPremium: billing.isPremium,
      usage: billing.usage,
      billingConfigured: Boolean(
        process.env.STRIPE_SECRET_KEY?.trim() && process.env.STRIPE_PRICE_ID?.trim(),
      ),
    });
    return;
  }
  const [user] = await db.select().from(users).where(eq(users.id, auth.userId));
  if (!user) {
    clearSessionCookie(res);
    res.json({
      user: null,
      plan: billing.plan,
      isPremium: billing.isPremium,
      usage: billing.usage,
      billingConfigured: Boolean(
        process.env.STRIPE_SECRET_KEY?.trim() && process.env.STRIPE_PRICE_ID?.trim(),
      ),
    });
    return;
  }
  res.json({
    user: { id: user.id, email: user.email },
    plan: billing.plan,
    isPremium: billing.isPremium,
    usage: billing.usage,
    billingConfigured: Boolean(
      process.env.STRIPE_SECRET_KEY?.trim() && process.env.STRIPE_PRICE_ID?.trim(),
    ),
  });
});

router.post("/auth/request-code", authCodeLimiter, async (req, res): Promise<void> => {
  const parsed = RequestAuthCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }

  const code = generateOtp();
  await db.insert(authCodes).values({
    email,
    codeHash: hashOtp(code),
    expiresAt: otpExpiresAt(),
  });

  const devExpose =
    process.env.NODE_ENV !== "production" || process.env.AUTH_EXPOSE_DEV_CODE === "true";

  if (devExpose) {
    res.json({
      ok: true,
      message: "Sign-in code created. In production this would be emailed to you.",
      devCode: code,
    });
    return;
  }

  const sent = await sendSignInCodeEmail(email, code);
  if (!sent) {
    res.status(503).json({
      error:
        "Email is not configured on this server. Ask the administrator to set RESEND_API_KEY or SMTP settings.",
    });
    return;
  }

  res.json({
    ok: true,
    message:
      "If that email can receive mail, a sign-in code was sent. Check your inbox (and spam folder).",
  });
});

router.post("/auth/verify-code", authCodeLimiter, async (req, res): Promise<void> => {
  const parsed = VerifyAuthCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  const code = parsed.data.code.trim();

  const [latest] = await db
    .select()
    .from(authCodes)
    .where(eq(authCodes.email, email))
    .orderBy(desc(authCodes.createdAt))
    .limit(1);

  if (!latest || latest.expiresAt < new Date() || !verifyOtpHash(code, latest.codeHash)) {
    res.status(401).json({ error: "Invalid or expired code. Request a new one." });
    return;
  }

  let [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) {
    [user] = await db.insert(users).values({ email }).returning();
  }

  const auth = getAuthContext(req);
  await db
    .update(conversations)
    .set({ userId: user.id, anonymousId: null })
    .where(
      and(isNull(conversations.userId), eq(conversations.anonymousId, auth.anonymousId)),
    );

  await db.delete(authCodes).where(eq(authCodes.email, email));

  setSessionCookie(res, user.id);
  res.json({ user: { id: user.id, email: user.email } });
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  clearSessionCookie(res);
  res.sendStatus(204);
});

router.get("/auth/export", async (req, res): Promise<void> => {
  const auth = getAuthContext(req);
  if (!auth.userId) {
    res.status(401).json({ error: "Sign in to export your data.", code: "sign_in_required" });
    return;
  }
  const data = await exportUserData(auth.userId);
  if (!data) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  res.setHeader("Content-Type", "application/json");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="techtutor-export-${auth.userId}.json"`,
  );
  res.send(JSON.stringify(data, null, 2));
});

router.delete("/auth/account", async (req, res): Promise<void> => {
  const auth = getAuthContext(req);
  if (!auth.userId) {
    res.status(401).json({ error: "Sign in to delete your account.", code: "sign_in_required" });
    return;
  }
  const ok = await deleteUserAccount(auth.userId);
  if (!ok) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  clearSessionCookie(res);
  res.sendStatus(204);
});

router.get("/site/meta", (_req, res): void => {
  res.json({
    supportEmail: supportEmail(),
    companyName: companyName(),
    developerFeaturesEnabled: developerFeaturesEnabled(),
  });
});

export default router;
