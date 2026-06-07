import type { Response } from "express";
import type OpenAI from "openai";
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/chat/completions";
import { asc, eq } from "drizzle-orm";
import { db, conversations, messages } from "@workspace/db";
import { getHelpTopicDetail, searchHelpTopics } from "./faq-search";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";
import { userExplicitlyRequestedGeneratedImage } from "./image-generation-gate";
import { logger } from "./logger";

function numEnv(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

const MAX_CONTEXT_MESSAGES = numEnv("CHAT_MAX_CONTEXT_MESSAGES", 20);
const MAX_OUT_QUICK = numEnv("CHAT_MAX_OUTPUT_TOKENS_QUICK", 3072);
const MAX_OUT_DETAILED = numEnv("CHAT_MAX_OUTPUT_TOKENS_DETAILED", 8192);

const TOOLS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_help_topics",
      description:
        "Search TechTutor help articles by keywords. Prefer **one** focused query that matches the user's intent; avoid multiple similar searches in a row. Use get_help_topic after you have a likely topic id.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Short search phrase, e.g. wifi password email photos",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_help_topic",
      description:
        "Load full step-by-step content for one topic id (from search_help_topics). Call at most once per topic unless the user changes direction—do not re-fetch the same id repeatedly.",
      parameters: {
        type: "object",
        properties: { topic_id: { type: "integer" } },
        required: ["topic_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_image",
      description:
        "Generate an illustrative image (streamed to the user). **Only** call this when the user explicitly asked for a picture, diagram, drawing, illustration, or to see what something looks like. Do **not** call proactively just because an answer could be visual. If they have not asked, explain in text only. Keep prompts simple and descriptive.",
      parameters: {
        type: "object",
        properties: {
          prompt: {
            type: "string",
            description:
              "A clear, descriptive prompt for the image. Be specific about what should be shown. e.g. 'A screenshot-style illustration of an iPhone Settings app showing the Wi-Fi toggle switch turned on'",
          },
        },
        required: ["prompt"],
      },
    },
  },
];

export function pickChatModel(params: {
  hasImages: boolean;
  hasPdf: boolean;
  answerMode?: "quick" | "detailed";
  messageLength: number;
}): string {
  const capable = process.env.OPENAI_CHAT_MODEL ?? "gpt-4o";
  const fast = process.env.OPENAI_CHAT_MODEL_FAST ?? "gpt-4o-mini";
  if (
    process.env.DISABLE_CHAT_MODEL_ROUTING === "1" ||
    process.env.DISABLE_CHAT_MODEL_ROUTING === "true"
  ) {
    return capable;
  }
  if (params.hasImages || params.hasPdf) return capable;
  if (params.answerMode === "detailed") return capable;
  if (params.messageLength > 0 && params.messageLength < 120) return fast;
  return capable;
}

export function trimHistoryRows<T extends { id: number }>(rows: T[]): T[] {
  if (rows.length <= MAX_CONTEXT_MESSAGES) return rows;
  return rows.slice(-MAX_CONTEXT_MESSAGES);
}

export async function runAssistantTurn(params: {
  client: OpenAI;
  model: string;
  messages: ChatCompletionMessageParam[];
  res: Response;
  suggestFollowUps: boolean;
  userQuestionPreview: string;
  answerMode?: "quick" | "detailed";
}): Promise<{ fullResponse: string; followUps: string[] }> {
  const msgs: ChatCompletionMessageParam[] = [...params.messages];
  const maxOut = params.answerMode === "quick" ? MAX_OUT_QUICK : MAX_OUT_DETAILED;

  let finalText = "";
  const generatedImages: string[] = [];

  for (let round = 0; round < 8; round++) {
    const resp = await params.client.chat.completions.create({
      model: params.model,
      max_completion_tokens: maxOut,
      messages: msgs,
      tools: TOOLS,
      tool_choice: "auto",
    });

    const choice = resp.choices[0]?.message;
    if (!choice) break;

    const toolCalls = choice.tool_calls;
    if (toolCalls?.length) {
      msgs.push(choice);
      for (const tc of toolCalls) {
        if (tc.type !== "function") continue;
        const name = tc.function.name;
        let out = "";
        try {
          const args = JSON.parse(tc.function.arguments || "{}") as Record<string, unknown>;
          if (name === "search_help_topics") {
            const q = String(args.query ?? "");
            const hits = await searchHelpTopics(q);
            out = JSON.stringify({ topics: hits });
          } else if (name === "get_help_topic") {
            const id = Number(args.topic_id);
            const t = await getHelpTopicDetail(id);
            out = t
              ? JSON.stringify({
                  title: t.title,
                  category: t.category,
                  description: t.description,
                  steps: t.steps,
                })
              : JSON.stringify({ error: "Topic not found" });
          } else if (name === "generate_image") {
            const prompt = String(args.prompt ?? "");
            if (!prompt.trim()) {
              out = JSON.stringify({ error: "prompt is required" });
            } else if (!userExplicitlyRequestedGeneratedImage(params.userQuestionPreview)) {
              out = JSON.stringify({
                error:
                  "Images are only generated when the user explicitly asks for a picture, diagram, drawing, or to see what something looks like. Reply in text only; suggest they ask if they want a visual.",
              });
            } else {
              try {
                const buf = await generateImageBuffer(prompt, "1024x1024");
                const b64 = buf.toString("base64");
                const dataUrl = `data:image/png;base64,${b64}`;
                const altText = prompt.slice(0, 80);
                generatedImages.push(`![${altText}](${dataUrl})`);
                params.res.write(`data: ${JSON.stringify({ image: dataUrl, imageAlt: altText })}\n\n`);
                out = JSON.stringify({
                  success: true,
                  instruction: "The image has already been sent to the user. Continue your explanation in text. Do NOT try to include the image data in your response — it is already visible to the user.",
                });
              } catch (imgErr) {
                logger.warn({ imgErr }, "Image generation failed");
                out = JSON.stringify({ error: "Image generation failed. Describe the concept in words instead." });
              }
            }
          } else {
            out = "{}";
          }
        } catch (e) {
          logger.warn({ e }, "tool execution error");
          out = JSON.stringify({ error: "tool_failed" });
        }
        msgs.push({
          role: "tool",
          tool_call_id: tc.id,
          content: out,
        });
      }
      continue;
    }

    finalText = choice.content?.trim() ?? "";
    break;
  }

  if (!finalText && generatedImages.length === 0) {
    finalText =
      "I'm sorry — I couldn't finish that answer. Please try asking again in a few words.";
  }

  const chunkSize = 72;
  for (let i = 0; i < finalText.length; i += chunkSize) {
    const part = finalText.slice(i, i + chunkSize);
    params.res.write(`data: ${JSON.stringify({ content: part })}\n\n`);
  }

  if (generatedImages.length > 0) {
    finalText = generatedImages.join("\n\n") + (finalText ? "\n\n" + finalText : "");
  }

  let followUps: string[] = [];
  if (params.suggestFollowUps !== false && finalText.length > 30) {
    try {
      followUps = await generateFollowUps(params.client, params.userQuestionPreview, finalText);
    } catch {
      followUps = [];
    }
  }

  return { fullResponse: finalText, followUps };
}

async function generateFollowUps(
  client: OpenAI,
  userQ: string,
  answer: string,
): Promise<string[]> {
  const resp = await client.chat.completions.create({
    model: process.env.OPENAI_FOLLOWUPS_MODEL ?? "gpt-4o-mini",
    max_completion_tokens: 220,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          'Return JSON only: {"followUps": string[]} with exactly 3 very short questions (max 10 words each) the user might ask next. Plain language.',
      },
      {
        role: "user",
        content: `User question (trimmed):\n${userQ.slice(0, 600)}\n\nAnswer (trimmed):\n${answer.slice(0, 1800)}`,
      },
    ],
  });
  const raw = resp.choices[0]?.message?.content;
  if (!raw) return [];
  const parsed = JSON.parse(raw) as { followUps?: string[] };
  return Array.isArray(parsed.followUps)
    ? parsed.followUps.slice(0, 3).filter((s) => typeof s === "string" && s.trim())
    : [];
}

export function scheduleConversationSummaryRefresh(
  client: OpenAI,
  conversationId: number,
  messageCount: number,
) {
  if (messageCount < 12) return;
  setImmediate(() => {
    void refreshSummary(client, conversationId).catch(() => {});
  });
}

async function refreshSummary(client: OpenAI, conversationId: number) {
  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId))
    .limit(1);
  if (!conv) return;
  const hist = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt))
    .limit(40);
  const lines = hist.map((m) => `${m.role}: ${m.content.slice(0, 400)}`).join("\n");
  const prev = conv.summary ?? "";
  const resp = await client.chat.completions.create({
    model: process.env.OPENAI_SUMMARY_MODEL ?? "gpt-4o-mini",
    max_completion_tokens: 500,
    messages: [
      {
        role: "system",
        content:
          "Update a short running summary (max 8 bullet lines) for a tech-support tutor. Merge with the prior summary. Plain text bullets only.",
      },
      {
        role: "user",
        content: `Prior summary:\n${prev}\n\nRecent messages:\n${lines}`,
      },
    ],
  });
  const next = resp.choices[0]?.message?.content?.trim();
  if (next) {
    await db
      .update(conversations)
      .set({ summary: next })
      .where(eq(conversations.id, conversationId));
  }
}
