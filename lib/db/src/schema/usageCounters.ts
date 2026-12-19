import { integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usageCounters = pgTable(
  "usage_counters",
  {
    id: serial("id").primaryKey(),
    subjectKey: text("subject_key").notNull(),
    periodKey: text("period_key").notNull(),
    aiMessages: integer("ai_messages").notNull().default(0),
    ttsRequests: integer("tts_requests").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("usage_counters_subject_period_idx").on(table.subjectKey, table.periodKey)],
);

export const insertUsageCounterSchema = createInsertSchema(usageCounters).omit({
  id: true,
  updatedAt: true,
});

export type UsageCounter = typeof usageCounters.$inferSelect;
export type InsertUsageCounter = z.infer<typeof insertUsageCounterSchema>;
