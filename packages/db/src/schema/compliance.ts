import {
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

/** Periodic verification checkpoints for the hash-chained audit ledger. */
export const auditCheckpoints = pgTable(
  "audit_checkpoints",
  {
    id: serial("id").primaryKey(),
    checkpointId: text("checkpoint_id").notNull().unique(),
    lastEventId: text("last_event_id").notNull(),
    lastHash: text("last_hash").notNull(),
    eventCount: integer("event_count").notNull(),
    verified: integer("verified").default(0).notNull(),
    verifiedBy: text("verified_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("audit_checkpoint_time_idx").on(table.createdAt),
  ],
);

/** Generated compliance reports aligned to BCBS 248 and internal controls. */
export const complianceReports = pgTable(
  "compliance_reports",
  {
    id: serial("id").primaryKey(),
    reportId: text("report_id").notNull().unique(),
    reportType: text("report_type").notNull(),
    periodStart: timestamp("period_start"),
    periodEnd: timestamp("period_end"),
    generatedBy: text("generated_by").references(() => user.id, {
      onDelete: "set null",
    }),
    status: text("status")
      .$type<"PENDING" | "READY" | "FAILED">()
      .default("PENDING")
      .notNull(),
    summary: jsonb("summary").$type<Record<string, unknown>>(),
    outputUri: text("output_uri"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("compliance_report_type_time_idx").on(table.reportType, table.createdAt),
  ],
);
