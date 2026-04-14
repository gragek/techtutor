import { integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { conversations } from "./conversations";

/** User image attachments persisted for vision follow-ups (base64, no data: prefix). */
export type MessageImageAttachment = {
  type: "image";
  mediaType: string;
  data: string;
};

/** PDF: text extracted server-side; binary kept for audit/replay limits. */
export type MessagePdfAttachment = {
  type: "pdf";
  mediaType: "application/pdf";
  data: string;
  extractedText: string;
};

export type MessageAttachment = MessageImageAttachment | MessagePdfAttachment;

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  attachments: jsonb("attachments").$type<MessageAttachment[] | null>(),
  /** 1 = helpful, -1 = not helpful, null = no feedback */
  userFeedback: integer("user_feedback"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
