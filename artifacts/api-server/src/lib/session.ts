import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

const SESSION_COOKIE = "tt_session";
const ANON_COOKIE = "tt_anon";
const SESSION_DAYS = 30;
const CODE_TTL_MS = 15 * 60 * 1000;

function sessionSecret(): string {
  const s = process.env.SESSION_SECRET?.trim();
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production (at least 16 characters)");
  }
  return "dev-techtutor-session-secret";
}

export function hashOtp(code: string): string {
  return createHmac("sha256", sessionSecret()).update(`otp:${code}`).digest("hex");
}

export function verifyOtpHash(code: string, hash: string): boolean {
  const expected = hashOtp(code);
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(hash));
  } catch {
    return false;
  }
}

export function generateOtp(): string {
  return String(randomInt(100000, 999999));
}

export function otpExpiresAt(): Date {
  return new Date(Date.now() + CODE_TTL_MS);
}

type SessionPayload = {
  userId: number;
  exp: number;
};

export function signSession(userId: number): string {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ userId, exp } satisfies SessionPayload)).toString(
    "base64url",
  );
  const sig = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionPayload;
    if (!data.userId || !data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export const cookieNames = {
  session: SESSION_COOKIE,
  anonymous: ANON_COOKIE,
} as const;

export function sessionCookieOptions(): {
  httpOnly: boolean;
  sameSite: "lax";
  secure: boolean;
  maxAge: number;
  path: string;
} {
  const secure = process.env.COOKIE_SECURE === "true";
  return {
    httpOnly: true,
    sameSite: "lax",
    secure,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

export function anonymousCookieOptions() {
  return {
    ...sessionCookieOptions(),
    maxAge: 365 * 24 * 60 * 60 * 1000,
  };
}
