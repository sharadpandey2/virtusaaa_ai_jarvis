import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

/** Operator decisions on alert cases. Feeds retraining and threshold tuning. */
export const operatorFeedback = pgTable(
  "operator_feedback",
  {
    id: serial("id").primaryKey(),
    feedbackId: text("feedback_id").notNull().unique(),
    caseId: text("case_id").notNull(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    decision: text("decision")
      .$type<
        | "MANUAL_MATCH_APPROVED"
        | "BREAK_OVERRIDE"
        | "FALSE_POSITIVE"
        | "CONFIRMED_ANOMALY"
        | "accepted"
        | "modified"
        | "rejected"
      >()
      .notNull(),
    notes: text("notes"),
    adjustedThreshold: doublePrecision("adjusted_threshold"),
    sortOrder: integer("sort_order"),
    modelSuggestion: text("model_suggestion"),
    analystDecision: text("analyst_decision"),
    outcome: text("outcome"),
    analystLabel: text("analyst_label"),
    timestampUtc: text("timestamp_utc"),
    noteText: text("note_text"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("operator_feedback_case_idx").on(table.caseId),
    index("operator_feedback_actor_idx").on(table.actorId),
  ],
);

/** Derived retraining signals written by feedback-retraining-service. */
export const retrainingSignals = pgTable(
  "retraining_signals",
  {
    id: serial("id").primaryKey(),
    feedbackId: text("feedback_id")
      .notNull()
      .references(() => operatorFeedback.feedbackId, { onDelete: "cascade" }),
    caseId: text("case_id").notNull(),
    decision: text("decision")
      .$type<
        | "MANUAL_MATCH_APPROVED"
        | "BREAK_OVERRIDE"
        | "FALSE_POSITIVE"
        | "CONFIRMED_ANOMALY"
      >()
      .notNull(),
    recommendedAnomalyThreshold: doublePrecision("recommended_anomaly_threshold")
      .notNull(),
    applied: boolean("applied").default(false).notNull(),
    recordedAt: timestamp("recorded_at").defaultNow().notNull(),
  },
  (table) => [
    index("retraining_signal_case_idx").on(table.caseId),
    index("retraining_signal_applied_idx").on(table.applied),
  ],
);

/** Current tunable thresholds for anomaly and matching decisions. */
export const modelThresholds = pgTable(
  "model_thresholds",
  {
    id: serial("id").primaryKey(),
    key: text("key").notNull().unique(),
    value: doublePrecision("value").notNull(),
    description: text("description"),
    updatedBy: text("updated_by").references(() => user.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("model_threshold_key_idx").on(table.key)],
);
