import type { Logger } from "pino";

type MaybeOpenAiHttpError = {
  status?: number;
  message?: string;
  code?: string;
  type?: string;
};

function asMaybeOpenAiHttpError(err: unknown): MaybeOpenAiHttpError | null {
  if (!err || typeof err !== "object") return null;
  const o = err as Record<string, unknown>;
  if (typeof o.status !== "number") return null;
  return {
    status: o.status,
    message: typeof o.message === "string" ? o.message : undefined,
    code: typeof o.code === "string" ? o.code : undefined,
    type: typeof o.type === "string" ? o.type : undefined,
  };
}

/**
 * Maps OpenAI / network errors to a short message safe to show API clients.
 */
export function clientFacingAssistantError(err: unknown): string {
  const apiErr = asMaybeOpenAiHttpError(err);
  if (apiErr) {
    const status = apiErr.status;
    const msg = apiErr.message ?? "";
    if (status === 401 || /api key|authentication|invalid.*key/i.test(msg)) {
      return "AI service authentication failed. Check the API key configuration.";
    }
    if (status === 429) {
      return "The AI service is rate-limited right now. Please wait a moment and try again.";
    }
    if (status === 402 || /insufficient_quota|quota/i.test(msg)) {
      return "AI service quota may be exceeded. Please try again later.";
    }
    if (msg.length > 0 && msg.length < 280) {
      return msg;
    }
  }
  if (err instanceof Error && err.message.length > 0 && err.message.length < 280) {
    return err.message;
  }
  return "The assistant could not complete a reply. Please try again.";
}

export function logAssistantFailure(logger: Logger, err: unknown): void {
  const apiErr = asMaybeOpenAiHttpError(err);
  if (apiErr) {
    logger.warn(
      { err, status: apiErr.status, code: apiErr.code, type: apiErr.type },
      "OpenAI chat request failed",
    );
    return;
  }
  logger.warn({ err }, "OpenAI chat request failed");
}
