function numEnv(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Thrown when no OpenAI API key is available. Carries HTTP status 503. */
export class OpenAIKeyMissingError extends Error {
  status = 503;
  code = "openai_not_configured";

  constructor() {
    super(
      "The AI service is not configured: OPENAI_API_KEY is not set on the server. Add it to .env and restart the API server.",
    );
    this.name = "OpenAIKeyMissingError";
  }
}

/** True when the server has its own OpenAI key (OPENAI_API_KEY). */
export function isOpenAIConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

/**
 * Shared OpenAI client options for all clients.
 *
 * - OPENAI_API_KEY (required unless `apiKeyOverride` is given, e.g. a user's own key)
 * - OPENAI_BASE_URL (optional; defaults to https://api.openai.com/v1)
 * - OPENAI_TIMEOUT_MS (default 120000), OPENAI_MAX_RETRIES (default 2)
 */
export function getOpenAIClientOptions(apiKeyOverride?: string): {
  apiKey: string;
  baseURL?: string;
  timeout: number;
  maxRetries: number;
} {
  const apiKey = apiKeyOverride?.trim() || process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new OpenAIKeyMissingError();
  }
  const baseURL = process.env.OPENAI_BASE_URL?.trim() || undefined;
  return {
    apiKey,
    ...(baseURL ? { baseURL } : {}),
    timeout: numEnv("OPENAI_TIMEOUT_MS", 120_000),
    maxRetries: numEnv("OPENAI_MAX_RETRIES", 2),
  };
}
