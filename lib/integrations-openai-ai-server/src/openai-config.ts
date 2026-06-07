function numEnv(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * Shared OpenAI HTTP client options (timeouts, retries) for all integrations clients.
 * OPENAI_TIMEOUT_MS (default 120000), OPENAI_MAX_RETRIES (default 2).
 */
export function getOpenAIClientOptions(): {
  apiKey: string;
  baseURL: string;
  timeout: number;
  maxRetries: number;
} {
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  if (!apiKey || !baseURL) {
    throw new Error(
      "AI_INTEGRATIONS_OPENAI_API_KEY and AI_INTEGRATIONS_OPENAI_BASE_URL must be set. Did you forget to provision the OpenAI AI integration?",
    );
  }
  return {
    apiKey,
    baseURL,
    timeout: numEnv("OPENAI_TIMEOUT_MS", 120_000),
    maxRetries: numEnv("OPENAI_MAX_RETRIES", 2),
  };
}
