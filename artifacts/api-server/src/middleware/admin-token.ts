import type { Request, Response, NextFunction } from "express";

export function requireAdminToken(req: Request, res: Response, next: NextFunction): void {
  const expected = process.env.FAQ_ADMIN_TOKEN?.trim();
  if (!expected) {
    res.status(503).json({
      error: "FAQ admin is not configured on this server (FAQ_ADMIN_TOKEN).",
    });
    return;
  }
  const header = req.headers["x-admin-token"];
  const token = typeof header === "string" ? header.trim() : "";
  if (!token || token !== expected) {
    res.status(401).json({ error: "Invalid admin token." });
    return;
  }
  next();
}
