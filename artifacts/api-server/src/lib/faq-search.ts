import { eq, sql } from "drizzle-orm";
import { db, faqTopicsTable } from "@workspace/db";

export type FaqSearchHit = {
  id: number;
  title: string;
  category: string;
  description: string;
};

export async function searchHelpTopics(query: string): Promise<FaqSearchHit[]> {
  const cleaned = query
    .trim()
    .slice(0, 80)
    .replace(/[%_\\]/g, " ")
    .replace(/\s+/g, " ");
  if (!cleaned) return [];

  const pattern = `%${cleaned}%`;

  return db
    .select({
      id: faqTopicsTable.id,
      title: faqTopicsTable.title,
      category: faqTopicsTable.category,
      description: faqTopicsTable.description,
    })
    .from(faqTopicsTable)
    .where(
      sql`(${faqTopicsTable.title} ILIKE ${pattern} OR ${faqTopicsTable.description} ILIKE ${pattern})`,
    )
    .limit(8);
}

export async function getHelpTopicDetail(topicId: number) {
  const [row] = await db
    .select()
    .from(faqTopicsTable)
    .where(eq(faqTopicsTable.id, topicId))
    .limit(1);
  return row ?? null;
}
