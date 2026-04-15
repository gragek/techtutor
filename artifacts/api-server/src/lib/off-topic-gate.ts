import type { Response } from "express";
import type OpenAI from "openai";
import { logger } from "./logger";

/** Exact assistant text when the off-topic gate fires (do not paraphrase). */
export const OFF_TOPIC_CANNED_REPLY = "I am sorry, I only talk tech!";

const CHUNK_SIZE = 72;

function writeSseContentChunks(res: Response, text: string): void {
  for (let i = 0; i < text.length; i += CHUNK_SIZE) {
    const part = text.slice(i, i + CHUNK_SIZE);
    res.write(`data: ${JSON.stringify({ content: part })}\n\n`);
  }
}

/**
 * Streams a short fixed reply in the same SSE shape as {@link runAssistantTurn}.
 */
export function streamCannedAssistantReply(
  res: Response,
  text: string,
  followUps: string[] = [],
): void {
  writeSseContentChunks(res, text);
  res.write(`data: ${JSON.stringify({ done: true, followUps })}\n\n`);
  res.end();
}

/**
 * When true, obvious non-tech chit-chat is rejected before the main chat model runs.
 * Fail-open on classifier errors so users are not blocked if the gate API fails.
 */
export async function isObviousOffTopic(
  client: OpenAI,
  userText: string,
): Promise<boolean> {
  const disabled =
    process.env.DISABLE_OFF_TOPIC_GATE === "1" ||
    process.env.DISABLE_OFF_TOPIC_GATE === "true";
  if (disabled) return false;

  const trimmed = userText.trim();
  if (!trimmed) return false;

  const model = process.env.OPENAI_OFFTOPIC_MODEL ?? "gpt-4o-mini";

  try {
    const resp = await client.chat.completions.create({
      model,
      max_completion_tokens: 8,
      temperature: 0,
      messages: [
        {
          role: "system",
          content: `You gate user messages for "TechTutor", which ONLY answers technology-help questions (devices, apps, email, Wi‑Fi, scams, settings, photos, video calls, printers, smart TVs, etc.).

Reply OUT only if the message is clearly NOT asking for technology help — e.g. pure sports teams/scores, celebrity gossip, politics, general trivia, homework with no tech angle, or casual chat with no device/problem.

Reply IN if there is any reasonable technology-help intent, including "how do I watch sports on my TV", "best app for…", or a vague question that could be tech-related.

Reply with exactly one token: OUT or IN. Nothing else.`,
        },
        { role: "user", content: trimmed.slice(0, 2000) },
      ],
    });
    const raw = resp.choices[0]?.message?.content?.trim().toUpperCase() ?? "IN";
    return raw.startsWith("OUT");
  } catch (err) {
    logger.warn({ err }, "Off-topic gate request failed; allowing message through");
    return false;
  }
}
