import express, { type Request, type Response, type NextFunction } from "express";

/** POST bodies with base64 vision images need a larger cap than typical JSON APIs. */
const LARGE_JSON_PATH = /^\/api\/openai\/conversations\/\d+\/messages\/?$/;

export function conditionalJsonBody(req: Request, res: Response, next: NextFunction): void {
  const pathOnly = (req.originalUrl ?? "").split("?")[0] ?? "";
  const needLarge = req.method === "POST" && LARGE_JSON_PATH.test(pathOnly);
  const limit = needLarge ? "36mb" : "512kb";
  express.json({ limit })(req, res, next);
}
