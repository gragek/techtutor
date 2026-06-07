import rateLimit from "express-rate-limit";

function numEnv(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function windowMs(): number {
  return numEnv("RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000);
}

/** Broad limit for all /api routes (FAQ, lists, etc.). Health checks are skipped. */
export const apiGeneralLimiter = rateLimit({
  windowMs: windowMs(),
  max: numEnv("RATE_LIMIT_API_MAX", 400),
  message: { error: "Too many requests. Please wait and try again." },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/healthz",
});

/** Stricter limit for OpenAI-backed endpoints (chat stream, TTS, new conversations). */
export const openaiCostLimiter = rateLimit({
  windowMs: windowMs(),
  max: numEnv("RATE_LIMIT_OPENAI_MAX", 30),
  message: { error: "Too many AI requests. Please wait before sending more messages." },
  standardHeaders: true,
  legacyHeaders: false,
});

/** Stricter limit for bulk-deleting all conversation history (destructive, DB-heavy). */
export const openaiBulkHistoryLimiter = rateLimit({
  windowMs: windowMs(),
  max: numEnv("RATE_LIMIT_OPENAI_BULK_DELETE_MAX", 10),
  message: { error: "Too many bulk delete requests. Please wait and try again." },
  standardHeaders: true,
  legacyHeaders: false,
});

/** Sign-in code requests and verification. */
export const authCodeLimiter = rateLimit({
  windowMs: windowMs(),
  max: numEnv("RATE_LIMIT_AUTH_CODE_MAX", 12),
  message: { error: "Too many sign-in attempts. Please wait and try again." },
  standardHeaders: true,
  legacyHeaders: false,
});
