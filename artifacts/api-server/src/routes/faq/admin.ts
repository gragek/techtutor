import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, faqTopicsTable } from "@workspace/db";
import {
  CreateFaqTopicBody,
  UpdateFaqTopicBody,
  GetFaqTopicParams,
} from "@workspace/api-zod";
import { requireAdminToken } from "../../middleware/admin-token";

const router: IRouter = Router();

router.use(requireAdminToken);

router.post("/faq/topics", async (req, res): Promise<void> => {
  const parsed = CreateFaqTopicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [topic] = await db
    .insert(faqTopicsTable)
    .values({
      title: parsed.data.title.trim(),
      description: parsed.data.description.trim(),
      icon: (parsed.data.icon ?? "book").trim() || "book",
      category: parsed.data.category.trim(),
      steps: parsed.data.steps.map((s: string) => s.trim()).filter(Boolean),
    })
    .returning();
  res.status(201).json(topic);
});

router.patch("/faq/topics/:id", async (req, res): Promise<void> => {
  const params = GetFaqTopicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateFaqTopicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const patch: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) patch.title = parsed.data.title.trim();
  if (parsed.data.description !== undefined) patch.description = parsed.data.description.trim();
  if (parsed.data.icon !== undefined) patch.icon = (parsed.data.icon ?? "book").trim() || "book";
  if (parsed.data.category !== undefined) patch.category = parsed.data.category.trim();
  if (parsed.data.steps !== undefined) {
    patch.steps = parsed.data.steps.map((s: string) => s.trim()).filter(Boolean);
  }

  const [updated] = await db
    .update(faqTopicsTable)
    .set(patch)
    .where(eq(faqTopicsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "FAQ topic not found" });
    return;
  }
  res.json(updated);
});

router.delete("/faq/topics/:id", async (req, res): Promise<void> => {
  const params = GetFaqTopicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(faqTopicsTable)
    .where(eq(faqTopicsTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "FAQ topic not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
