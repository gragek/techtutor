import { Router, type IRouter } from "express";
import type { Request } from "express";
import { randomUUID } from "node:crypto";
import { eq, desc, inArray } from "drizzle-orm";
import {
  db,
  conversations,
  conversationShares,
  messages,
  type MessageAttachment,
  type MessageImageAttachment,
  type MessagePdfAttachment,
} from "@workspace/db";
import { textToSpeech } from "@workspace/integrations-openai-ai-server/audio";
import OpenAI from "openai";
import {
  CreateOpenaiConversationBody,
  UpdateOpenaiConversationBody,
  GetOpenaiConversationParams,
  DeleteOpenaiConversationParams,
  ListOpenaiMessagesParams,
  SendOpenaiMessageParams,
  SendOpenaiMessageBody,
  SubmitOpenaiMessageFeedbackParams,
  SubmitOpenaiMessageFeedbackBody,
} from "@workspace/api-zod";
import { assertUserTextAllowed } from "../../lib/moderation";
import { openaiCostLimiter, openaiBulkHistoryLimiter } from "../../middleware/rate-limit";
import { buildSystemPrompt, type UserProfilePayload } from "../../lib/chat-prompt";
import { searchHelpTopics } from "../../lib/faq-search";
import {
  pickChatModel,
  runAssistantTurn,
  scheduleConversationSummaryRefresh,
  trimHistoryRows,
} from "../../lib/chat-runner";
import { dbRowToChatParam } from "../../lib/openai-messages";
import { messageForClient } from "../../lib/message-serializer";
import { extractPdfTextFromBase64 } from "../../lib/pdf-extract";
import { getOpenAIClientOptions, openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../../lib/logger";
import {
  clientFacingAssistantError,
  logAssistantFailure,
} from "../../lib/openai-route-errors";
import {
  isObviousOffTopic,
  OFF_TOPIC_CANNED_REPLY,
  streamCannedAssistantReply,
} from "../../lib/off-topic-gate";
import { getAuthContext } from "../../lib/auth-context";
import {
  assertAiMessageAllowed,
  assertTtsAllowed,
  recordAiMessageUsage,
  recordTtsUsage,
} from "../../lib/billing/usage";
import {
  hasCustomApiKeyHeader,
  UsageLimitError,
} from "../../lib/billing/entitlements";
import {
  getOwnedConversation,
  newConversationValues,
  ownershipCondition,
} from "../../lib/conversation-access";

const router: IRouter = Router();

const MAX_USER_MESSAGE_CHARS = 8000;
const MAX_CONVERSATION_TITLE_CHARS = 200;
const MAX_TTS_CHARS = 4096;

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_VISION_IMAGES = 6;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

const MAX_PDF_DOCUMENTS = 2;
const MAX_PDF_BYTES = 2 * 1024 * 1024;
const MAX_PDF_TEXT_CHARS = 12_000;

function getClient(req: Request): OpenAI {
  const customKey = req.headers["x-custom-api-key"];
  if (customKey && typeof customKey === "string") {
    const trimmed = customKey.trim();
    if (trimmed.length < 10) {
      const err = new Error("Invalid API key");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    return new OpenAI({ ...getOpenAIClientOptions(), apiKey: trimmed });
  }
  return openai;
}

function bytesFromBase64(data: string): number {
  const clean = data.replace(/\s/g, "");
  try {
    return Buffer.from(clean, "base64").length;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

type IncomingImage = { type?: "image"; mediaType: string; data: string };

function validateAndNormalizeImages(raw: IncomingImage[] | undefined): MessageImageAttachment[] {
  if (!raw?.length) return [];
  if (raw.length > MAX_VISION_IMAGES) {
    const err = new Error(`At most ${MAX_VISION_IMAGES} images per message`);
    (err as Error & { status?: number }).status = 400;
    throw err;
  }
  const out: MessageImageAttachment[] = [];
  for (const img of raw) {
    const mt = img.mediaType?.toLowerCase()?.trim();
    if (!mt || !ALLOWED_IMAGE_TYPES.has(mt)) {
      const err = new Error(`Unsupported image type: ${img.mediaType ?? "missing"}`);
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    if (!img.data || typeof img.data !== "string") {
      const err = new Error("Each image must include base64 data");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    const clean = img.data.replace(/\s/g, "");
    if (bytesFromBase64(clean) > MAX_IMAGE_BYTES) {
      const err = new Error("Each image must be at most about 3MB");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    out.push({ type: "image", mediaType: mt, data: clean });
  }
  return out;
}

type IncomingPdf = { mediaType: string; data: string };

async function validateAndNormalizePdfs(raw: IncomingPdf[] | undefined): Promise<MessagePdfAttachment[]> {
  if (!raw?.length) return [];
  if (raw.length > MAX_PDF_DOCUMENTS) {
    const err = new Error(`At most ${MAX_PDF_DOCUMENTS} PDF documents per message`);
    (err as Error & { status?: number }).status = 400;
    throw err;
  }
  const out: MessagePdfAttachment[] = [];
  for (const doc of raw) {
    if (doc.mediaType !== "application/pdf") {
      const err = new Error("Only application/pdf documents are supported");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    if (!doc.data || typeof doc.data !== "string") {
      const err = new Error("Each document must include base64 data");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    const clean = doc.data.replace(/\s/g, "");
    if (bytesFromBase64(clean) > MAX_PDF_BYTES) {
      const err = new Error("Each PDF must be at most 2MB");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    const extractedText = await extractPdfTextFromBase64(clean, MAX_PDF_TEXT_CHARS);
    if (!extractedText.trim()) {
      const err = new Error("Could not read text from PDF (it may be scanned images only)");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    out.push({
      type: "pdf",
      mediaType: "application/pdf",
      data: clean,
      extractedText,
    });
  }
  return out;
}

router.get("/openai/conversations", async (req, res): Promise<void> => {
  const auth = getAuthContext(req);
  const rows = await db
    .select()
    .from(conversations)
    .where(ownershipCondition(auth))
    .orderBy(desc(conversations.createdAt));
  res.json(rows);
});

router.post("/openai/conversations", openaiCostLimiter, async (req, res): Promise<void> => {
  const parsed = CreateOpenaiConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.title.length > MAX_CONVERSATION_TITLE_CHARS) {
    res.status(400).json({
      error: `Title must be at most ${MAX_CONVERSATION_TITLE_CHARS} characters`,
    });
    return;
  }

  await assertUserTextAllowed(parsed.data.title);

  const auth = getAuthContext(req);
  const [conversation] = await db
    .insert(conversations)
    .values(newConversationValues(auth, parsed.data.title))
    .returning();

  res.status(201).json(conversation);
});

router.delete("/openai/conversations", openaiBulkHistoryLimiter, async (req, res): Promise<void> => {
  const auth = getAuthContext(req);
  const owned = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(ownershipCondition(auth));
  const ids = owned.map((r) => r.id);
  if (ids.length > 0) {
    await db.delete(conversations).where(inArray(conversations.id, ids));
  }
  res.sendStatus(204);
});

router.get("/openai/conversations/:id", async (req, res): Promise<void> => {
  const params = GetOpenaiConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const auth = getAuthContext(req);
  const conversation = await getOwnedConversation(auth, params.data.id);

  if (!conversation) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, params.data.id))
    .orderBy(messages.createdAt);

  res.json({
    ...conversation,
    messages: msgs.map(messageForClient),
  });
});

router.patch("/openai/conversations/:id", async (req, res): Promise<void> => {
  const params = GetOpenaiConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateOpenaiConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const title = parsed.data.title.trim();
  if (!title) {
    res.status(400).json({ error: "Title cannot be empty" });
    return;
  }
  if (title.length > MAX_CONVERSATION_TITLE_CHARS) {
    res.status(400).json({
      error: `Title must be at most ${MAX_CONVERSATION_TITLE_CHARS} characters`,
    });
    return;
  }

  await assertUserTextAllowed(title);

  const auth = getAuthContext(req);
  const existing = await getOwnedConversation(auth, params.data.id);
  if (!existing) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const [updated] = await db
    .update(conversations)
    .set({ title })
    .where(eq(conversations.id, params.data.id))
    .returning();

  res.json(updated);
});

router.delete("/openai/conversations/:id", async (req, res): Promise<void> => {
  const params = DeleteOpenaiConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const auth = getAuthContext(req);
  const existing = await getOwnedConversation(auth, params.data.id);
  if (!existing) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  await db.delete(conversations).where(eq(conversations.id, params.data.id));

  res.sendStatus(204);
});

router.post("/openai/conversations/:id/share", async (req, res): Promise<void> => {
  const params = GetOpenaiConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const auth = getAuthContext(req);
  const existing = await getOwnedConversation(auth, params.data.id);
  if (!existing) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const token = randomUUID().replace(/-/g, "");
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await db.insert(conversationShares).values({
    conversationId: params.data.id,
    token,
    expiresAt,
  });

  res.status(201).json({
    token,
    sharePath: `/share/${token}`,
    expiresAt: expiresAt.toISOString(),
  });
});

router.get("/openai/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = ListOpenaiMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const auth = getAuthContext(req);
  const existing = await getOwnedConversation(auth, params.data.id);
  if (!existing) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, params.data.id))
    .orderBy(messages.createdAt);

  res.json(msgs.map(messageForClient));
});

router.post("/openai/messages/:messageId/feedback", async (req, res): Promise<void> => {
  const params = SubmitOpenaiMessageFeedbackParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = SubmitOpenaiMessageFeedbackBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [row] = await db
    .select()
    .from(messages)
    .where(eq(messages.id, params.data.messageId))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Message not found" });
    return;
  }
  if (row.role !== "assistant") {
    res.status(400).json({ error: "Feedback is only stored for assistant messages" });
    return;
  }

  const auth = getAuthContext(req);
  const conv = await getOwnedConversation(auth, row.conversationId);
  if (!conv) {
    res.status(404).json({ error: "Message not found" });
    return;
  }

  await db
    .update(messages)
    .set({ userFeedback: body.data.rating })
    .where(eq(messages.id, params.data.messageId));

  res.sendStatus(204);
});

router.post("/openai/conversations/:id/messages", openaiCostLimiter, async (req, res): Promise<void> => {
  const params = SendOpenaiMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = SendOpenaiMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  let imageAttachments: MessageImageAttachment[];
  try {
    imageAttachments = validateAndNormalizeImages(body.data.images);
  } catch (e) {
    const err = e as Error & { status?: number };
    if (err.status === 400) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw e;
  }

  let pdfAttachments: MessagePdfAttachment[];
  try {
    pdfAttachments = await validateAndNormalizePdfs(body.data.documents);
  } catch (e) {
    const err = e as Error & { status?: number };
    if (err.status === 400) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw e;
  }

  const text = body.data.content.trim();
  if (!text && imageAttachments.length === 0 && pdfAttachments.length === 0) {
    res.status(400).json({ error: "Message must include text, images, and/or a PDF" });
    return;
  }

  if (text.length > MAX_USER_MESSAGE_CHARS) {
    res.status(400).json({
      error: `Message text must be at most ${MAX_USER_MESSAGE_CHARS} characters`,
    });
    return;
  }

  const client = getClient(req);
  const faqPrefetchPromise = text.trim()
    ? searchHelpTopics(text)
    : Promise.resolve([]);
  const offTopicPromise =
    text.trim().length > 0 ? isObviousOffTopic(client, text) : Promise.resolve(false);

  try {
    await Promise.all([
      ...(text ? [assertUserTextAllowed(text)] : []),
      ...pdfAttachments.map((p) =>
        assertUserTextAllowed(p.extractedText.slice(0, 8000)),
      ),
      offTopicPromise,
    ]);
  } catch (e) {
    const err = e as Error & { status?: number; code?: string };
    if (err.status === 400) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw e;
  }

  const offTopic = await offTopicPromise;

  const auth = getAuthContext(req);
  const conversation = await getOwnedConversation(auth, params.data.id);

  if (!conversation) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  if (!hasCustomApiKeyHeader(req.headers["x-custom-api-key"])) {
    try {
      await assertAiMessageAllowed(auth);
    } catch (e) {
      if (e instanceof UsageLimitError) {
        res.status(402).json({
          error: e.message,
          code: e.code,
          limitType: e.limitType,
        });
        return;
      }
      throw e;
    }
  }

  const combinedAttachments: MessageAttachment[] | null =
    imageAttachments.length + pdfAttachments.length > 0
      ? [...imageAttachments, ...pdfAttachments]
      : null;

  const displayContent =
    text ||
    (imageAttachments.length ? "📷 Shared a photo" : "") ||
    (pdfAttachments.length ? "📄 Shared a PDF document" : "");

  const [userMessageRow] = await db
    .insert(messages)
    .values({
      conversationId: params.data.id,
      role: "user",
      content: displayContent,
      attachments: combinedAttachments,
    })
    .returning({ id: messages.id });

  const userMessageId = userMessageRow?.id;

  const historyFull = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, params.data.id))
    .orderBy(messages.createdAt);

  const historyTrimmed = trimHistoryRows(historyFull);

  if (offTopic) {
    const offTopicStarted = Date.now();
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    streamCannedAssistantReply(res, OFF_TOPIC_CANNED_REPLY, []);
    await db.insert(messages).values({
      conversationId: params.data.id,
      role: "assistant",
      content: OFF_TOPIC_CANNED_REPLY,
    });
    const nextCount = historyFull.length + 1;
    scheduleConversationSummaryRefresh(client, params.data.id, nextCount);
    if (!hasCustomApiKeyHeader(req.headers["x-custom-api-key"])) {
      await recordAiMessageUsage(auth);
    }
    logger.info(
      {
        conversationId: params.data.id,
        durationMs: Date.now() - offTopicStarted,
        path: "off_topic_canned",
      },
      "assistant reply completed",
    );
    return;
  }

  const [faqPrefetch] = await Promise.all([faqPrefetchPromise]);

  const profile = body.data.userProfile as UserProfilePayload | undefined;
  const systemPrompt = buildSystemPrompt({
    answerMode: body.data.answerMode,
    conversationSummary: conversation.summary,
    userProfile: profile,
    faqPrefetch,
  });

  const chatMessages = [
    { role: "system" as const, content: systemPrompt },
    ...historyTrimmed.map(dbRowToChatParam),
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const model = pickChatModel({
    hasImages: imageAttachments.length > 0,
    hasPdf: pdfAttachments.length > 0,
    answerMode: body.data.answerMode,
    messageLength: text.length,
  });

  const turnStarted = Date.now();
  try {
    const { fullResponse } = await runAssistantTurn({
      client,
      model,
      messages: chatMessages,
      res,
      suggestFollowUps: body.data.suggestFollowUps !== false,
      userQuestionPreview: text || displayContent,
      answerMode: body.data.answerMode,
    });

    await db.insert(messages).values({
      conversationId: params.data.id,
      role: "assistant",
      content: fullResponse,
    });

    const nextCount = historyFull.length + 1;
    scheduleConversationSummaryRefresh(client, params.data.id, nextCount);

    if (!hasCustomApiKeyHeader(req.headers["x-custom-api-key"])) {
      await recordAiMessageUsage(auth);
    }

    res.end();
    logger.info(
      {
        conversationId: params.data.id,
        durationMs: Date.now() - turnStarted,
        model,
        path: "assistant_turn",
      },
      "assistant reply completed",
    );
  } catch (err) {
    logger.warn(
      {
        conversationId: params.data.id,
        durationMs: Date.now() - turnStarted,
        model,
        err,
      },
      "assistant turn failed",
    );
    logAssistantFailure(logger, err);
    if (!res.headersSent && userMessageId != null) {
      await db.delete(messages).where(eq(messages.id, userMessageId));
    }
    if (res.headersSent) {
      try {
        res.end();
      } catch {
        /* ignore */
      }
      return;
    }
    res.status(502).json({ error: clientFacingAssistantError(err) });
  }
});

router.post("/openai/tts", openaiCostLimiter, async (req, res): Promise<void> => {
  const { text } = req.body;
  if (!text || typeof text !== "string") {
    res.status(400).json({ error: "text is required" });
    return;
  }

  if (text.length > MAX_TTS_CHARS) {
    res.status(400).json({
      error: `Text must be at most ${MAX_TTS_CHARS} characters for read-aloud`,
    });
    return;
  }

  await assertUserTextAllowed(text);

  const auth = getAuthContext(req);
  if (!hasCustomApiKeyHeader(req.headers["x-custom-api-key"])) {
    try {
      await assertTtsAllowed(auth);
    } catch (e) {
      if (e instanceof UsageLimitError) {
        res.status(402).json({
          error: e.message,
          code: e.code,
          limitType: e.limitType,
        });
        return;
      }
      throw e;
    }
  }

  const customKey = req.headers["x-custom-api-key"];
  if (customKey && typeof customKey === "string") {
    const customClient = new OpenAI({ ...getOpenAIClientOptions(), apiKey: customKey.trim() });
    const mp3 = await customClient.audio.speech.create({
      model: "tts-1",
      voice: "nova",
      input: text,
    });
    const buffer = Buffer.from(await mp3.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", buffer.length.toString());
    res.send(buffer);
    if (!hasCustomApiKeyHeader(req.headers["x-custom-api-key"])) {
      await recordTtsUsage(auth);
    }
    return;
  }

  const buffer = await textToSpeech(text, "nova");
  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader("Content-Length", buffer.length.toString());
  res.send(buffer);
  if (!hasCustomApiKeyHeader(req.headers["x-custom-api-key"])) {
    await recordTtsUsage(auth);
  }
});

export default router;
