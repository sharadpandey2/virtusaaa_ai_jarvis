import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { alertCases } from "./liquidity";

/** Timeline of every change on an alert case (created, assigned, status change, comment, resolved). */
export const caseEvents = pgTable(
  "case_events",
  {
    id: serial("id").primaryKey(),
    caseId: text("case_id")
      .notNull()
      .references(() => alertCases.caseId, { onDelete: "cascade" }),
    eventType: text("event_type")
      .$type<
        | "CREATED"
        | "STATUS_CHANGED"
        | "ASSIGNED"
        | "COMMENT"
        | "ESCALATED"
        | "RESOLVED"
      >()
      .notNull(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    note: text("note"),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("case_event_case_time_idx").on(table.caseId, table.createdAt),
    index("case_event_actor_idx").on(table.actorId),
  ],
);

/** Optional SLA targets per severity / category for alert case handling. */
export const alertSlaPolicies = pgTable(
  "alert_sla_policies",
  {
    id: serial("id").primaryKey(),
    policyId: text("policy_id").notNull().unique(),
    category: text("category").notNull(),
    severity: text("severity")
      .$type<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">()
      .notNull(),
    acknowledgeMinutes: integer("acknowledge_minutes").notNull(),
    resolveMinutes: integer("resolve_minutes").notNull(),
    escalationTeam: text("escalation_team"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("alert_sla_category_severity_idx").on(table.category, table.severity),
  ],
);
