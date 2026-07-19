import { pgTable, serial, text, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const patternsTable = pgTable("patterns", {
  id: serial("id").primaryKey(),
  pattern: text("pattern").notNull().unique(), // e.g. "D,T,D"
  nextD: integer("next_d").default(0).notNull(),
  nextT: integer("next_t").default(0).notNull(),
  totalSeen: integer("total_seen").default(0).notNull(),
  successRate: real("success_rate").default(0).notNull(),
  dominantNext: text("dominant_next").notNull(), // "D" | "T"
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

export const insertPatternSchema = createInsertSchema(patternsTable).omit({ id: true });
export type InsertPattern = z.infer<typeof insertPatternSchema>;
export type Pattern = typeof patternsTable.$inferSelect;
