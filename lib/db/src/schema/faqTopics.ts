import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const faqTopicsTable = pgTable("faq_topics", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  category: text("category").notNull(),
  steps: text("steps").array().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFaqTopicSchema = createInsertSchema(faqTopicsTable).omit({ id: true, createdAt: true });
export type InsertFaqTopic = z.infer<typeof insertFaqTopicSchema>;
export type FaqTopic = typeof faqTopicsTable.$inferSelect;
