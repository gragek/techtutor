import { eq, sql } from "drizzle-orm";
import { db, faqTopicsTable, type FaqTopic } from "@workspace/db";

export type FaqSearchHit = {
  id: number;
  title: string;
  category: string;
  description: string;
};

function numEnv(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

const SEARCH_TTL_MS = numEnv("FAQ_SEARCH_CACHE_TTL_MS", 60_000);
const SEARCH_MAX_ENTRIES = numEnv("FAQ_SEARCH_CACHE_MAX_ENTRIES", 256);
const TOPIC_TTL_MS = numEnv("FAQ_TOPIC_CACHE_TTL_MS", 300_000);
const TOPIC_MAX_ENTRIES = numEnv("FAQ_TOPIC_CACHE_MAX_ENTRIES", 128);

type SearchCacheEntry = { at: number; hits: FaqSearchHit[] };
const searchCache = new Map<string, SearchCacheEntry>();

type TopicCacheEntry = { at: number; row: FaqTopic | null };
const topicCache = new Map<number, TopicCacheEntry>();

function evictOldest<K, V>(map: Map<K, V>): void {
  const first = map.keys().next().value;
  if (first !== undefined) map.delete(first);
}

export async function searchHelpTopics(query: string): Promise<FaqSearchHit[]> {
  const cleaned = query
    .trim()
    .slice(0, 80)
    .replace(/[%_\\]/g, " ")
    .replace(/\s+/g, " ");
  if (!cleaned) return [];

  const key = cleaned.toLowerCase();
  const now = Date.now();
  const cached = searchCache.get(key);
  if (cached && now - cached.at < SEARCH_TTL_MS) {
    return cached.hits;
  }

  const pattern = `%${cleaned}%`;

  const hits = await db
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

  while (searchCache.size >= SEARCH_MAX_ENTRIES) {
    evictOldest(searchCache);
  }
  searchCache.set(key, { at: now, hits });

  return hits;
}

export async function getHelpTopicDetail(topicId: number) {
  const now = Date.now();
  const cached = topicCache.get(topicId);
  if (cached && now - cached.at < TOPIC_TTL_MS) {
    return cached.row;
  }

  const [row] = await db
    .select()
    .from(faqTopicsTable)
    .where(eq(faqTopicsTable.id, topicId))
    .limit(1);
  const result = row ?? null;

  while (topicCache.size >= TOPIC_MAX_ENTRIES) {
    evictOldest(topicCache);
  }
  topicCache.set(topicId, { at: now, row: result });

  return result;
}
