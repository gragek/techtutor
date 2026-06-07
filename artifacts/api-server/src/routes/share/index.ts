import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, conversationShares, conversations, messages } from "@workspace/db";
import { messageForClient } from "../../lib/message-serializer";

const router: IRouter = Router();

router.get("/share/:token", async (req, res): Promise<void> => {
  const token = String(req.params.token ?? "").trim();
  if (!token || token.length > 64) {
    res.status(400).json({ error: "Invalid share link" });
    return;
  }

  const [share] = await db
    .select()
    .from(conversationShares)
    .where(eq(conversationShares.token, token));

  if (!share) {
    res.status(404).json({ error: "This share link is not valid or has expired." });
    return;
  }

  if (share.expiresAt && share.expiresAt < new Date()) {
    res.status(404).json({ error: "This share link has expired." });
    return;
  }

  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, share.conversationId));

  if (!conversation) {
    res.status(404).json({ error: "Conversation no longer exists." });
    return;
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversation.id))
    .orderBy(messages.createdAt);

  res.json({
    title: conversation.title,
    createdAt: conversation.createdAt,
    messages: msgs.map(messageForClient),
  });
});

export default router;
