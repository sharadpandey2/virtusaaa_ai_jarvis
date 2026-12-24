import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** Retraining jobs queued, approved, or deployed from reconciliation feedback. */
export const reconciliationRetrainingCandidates = pgTable(
  "reconciliation_retraining_candidates",
  {
    id: text("id").primaryKey(),
    sortOrder: integer("sort_order").default(0).notNull(),
    model: text("model").notNull(),
    change: text("change").notNull(),
    samples: integer("samples").notNull(),
    expectedImpact: text("expected_impact").notNull(),
    status: text("status").notNull(),
  },
);

/** Saved copilot draft edits and their sent state. */
export const reconciliationCopilotDrafts = pgTable("reconciliation_copilot_drafts", {
  draftId: text("draft_id").primaryKey(),
  body: text("body").notNull(),
  sent: boolean("sent").default(false).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Small scalar/projection state for reconciliation (captured count, resolved ids). */
export const reconciliationStateMeta = pgTable("reconciliation_state_meta", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
