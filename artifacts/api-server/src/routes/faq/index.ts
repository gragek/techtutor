import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, faqTopicsTable } from "@workspace/db";
import { GetFaqTopicParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/faq/topics", async (_req, res): Promise<void> => {
  const topics = await db
    .select({
      id: faqTopicsTable.id,
      title: faqTopicsTable.title,
      description: faqTopicsTable.description,
      icon: faqTopicsTable.icon,
      category: faqTopicsTable.category,
    })
    .from(faqTopicsTable)
    .orderBy(faqTopicsTable.category, faqTopicsTable.title);

  res.json(topics);
});

router.get("/faq/topics/:id", async (req, res): Promise<void> => {
  const params = GetFaqTopicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [topic] = await db
    .select()
    .from(faqTopicsTable)
    .where(eq(faqTopicsTable.id, params.data.id));

  if (!topic) {
    res.status(404).json({ error: "FAQ topic not found" });
    return;
  }

  res.json(topic);
});

export default router;
