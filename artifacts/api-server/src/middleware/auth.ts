import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import type { AuthContext } from "../lib/auth-context";
import {
  anonymousCookieOptions,
  cookieNames,
  sessionCookieOptions,
  signSession,
  verifySession,
} from "../lib/session";

declare global {
  namespace Express {
    interface Request {
      auth: AuthContext;
    }
  }
}

export function attachAuthContext(req: Request, res: Response, next: NextFunction): void {
  let anonymousId = req.cookies?.[cookieNames.anonymous];
  if (typeof anonymousId !== "string" || !anonymousId.trim()) {
    anonymousId = randomUUID();
    res.cookie(cookieNames.anonymous, anonymousId, anonymousCookieOptions());
  }

  const session = verifySession(req.cookies?.[cookieNames.session]);
  req.auth = {
    userId: session?.userId ?? null,
    anonymousId,
  };
  next();
}

export function setSessionCookie(res: Response, userId: number): void {
  res.cookie(cookieNames.session, signSession(userId), sessionCookieOptions());
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(cookieNames.session, { path: "/" });
}
