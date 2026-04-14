import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "./logger";

const disabled =
  process.env.DISABLE_CONTENT_MODERATION === "1" ||
  process.env.DISABLE_CONTENT_MODERATION === "true";

const MODEL = process.env.OPENAI_MODERATION_MODEL ?? "omni-moderation-latest";
const MAX_INPUT = 32_000;

/**
 * Blocks disallowed content via OpenAI Moderations. Fails open if the API errors
 * (availability) but fails closed when the model explicitly flags input.
 */
export async function assertUserTextAllowed(text: string): Promise<void> {
  if (disabled) return;
  const trimmed = text.trim();
  if (!trimmed) return;

  try {
    const mod = await openai.moderations.create({
      model: MODEL,
      input: trimmed.slice(0, MAX_INPUT),
    });
    const r = mod.results[0];
    if (r?.flagged) {
      const err = new Error(
        "This message could not be sent. Please remove harmful or disallowed content and try again.",
      );
      (err as Error & { status?: number }).status = 400;
      (err as Error & { code?: string }).code = "content_policy";
      throw err;
    }
  } catch (e) {
    const err = e as Error & { status?: number; code?: string };
    if (err.status === 400 && err.code === "content_policy") throw e;
    logger.warn({ err }, "Content moderation request failed; allowing message");
  }
}
