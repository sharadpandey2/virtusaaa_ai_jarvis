import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const workspaceStates = pgTable("workspace_states", {
  workspace: text("workspace").primaryKey(),
  state: jsonb("state").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
