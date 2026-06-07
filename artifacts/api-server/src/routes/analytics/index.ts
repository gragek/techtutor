import { Router, type IRouter } from "express";
import { eq, sql, desc } from "drizzle-orm";
import { db, messages, conversations, searchEvents } from "@workspace/db";
import { RecordSearchEventBody } from "@workspace/api-zod";
import { requireAdminToken } from "../../middleware/admin-token";

const router: IRouter = Router();

router.post("/analytics/search-events", async (req, res): Promise<void> => {
  const parsed = RecordSearchEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const query = parsed.data.query.trim().slice(0, 200);
  if (!query) {
    res.sendStatus(204);
    return;
  }
  await db.insert(searchEvents).values({
    query: query.toLowerCase(),
    resultCount: parsed.data.resultCount,
    source: parsed.data.source?.trim().slice(0, 32) || "global",
  });
  res.sendStatus(204);
});

router.get("/analytics/summary", requireAdminToken, async (_req, res): Promise<void> => {
  const [convRow] = await db.select({ count: sql<number>`count(*)::int` }).from(conversations);
  const [msgRow] = await db.select({ count: sql<number>`count(*)::int` }).from(messages);
  const [helpfulRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(messages)
    .where(eq(messages.userFeedback, 1));
  const [notHelpfulRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(messages)
    .where(eq(messages.userFeedback, -1));

  const failed = await db
    .select({
      query: searchEvents.query,
      count: sql<number>`count(*)::int`,
    })
    .from(searchEvents)
    .where(eq(searchEvents.resultCount, 0))
    .groupBy(searchEvents.query)
    .orderBy(desc(sql`count(*)`))
    .limit(10);

  res.json({
    conversationCount: convRow?.count ?? 0,
    messageCount: msgRow?.count ?? 0,
    helpfulCount: helpfulRow?.count ?? 0,
    notHelpfulCount: notHelpfulRow?.count ?? 0,
    topFailedSearches: failed.map((r) => ({ query: r.query, count: r.count })),
  });
});

export default router;
