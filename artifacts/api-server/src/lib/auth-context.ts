import type { Request } from "express";

export type AuthContext = {
  userId: number | null;
  anonymousId: string;
};

export function getAuthContext(req: Request): AuthContext {
  const ctx = (req as Request & { auth?: AuthContext }).auth;
  if (!ctx?.anonymousId) {
    throw new Error("Auth middleware must run before this handler");
  }
  return ctx;
}
