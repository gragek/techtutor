import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** Anonymous aggregate-only search telemetry (no user id). */
export const searchEvents = pgTable("search_events", {
  id: serial("id").primaryKey(),
  query: text("query").notNull(),
  resultCount: integer("result_count").notNull(),
  source: text("source").notNull().default("global"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
