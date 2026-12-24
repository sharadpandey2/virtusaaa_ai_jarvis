import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

/** Reference statements (expected payments, bank statements) matched against cash transactions. */
export const referenceEntries = pgTable(
  "reference_entries",
  {
    id: serial("id").primaryKey(),
    referenceId: text("reference_id").notNull().unique(),
    entityId: text("entity_id").notNull(),
    accountId: text("account_id"),
    amount: doublePrecision("amount").notNull(),
    currency: text("currency").notNull(),
    direction: text("direction").$type<"CREDIT" | "DEBIT">().notNull(),
    valueDate: text("value_date").notNull(),
    counterparty: text("counterparty"),
    reference: text("reference"),
    sourceFormat: text("source_format"),
    status: text("status")
      .$type<"OPEN" | "MATCHED" | "VOID">()
      .default("OPEN")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("reference_entry_entity_idx").on(table.entityId),
    index("reference_entry_status_idx").on(table.status),
    index("reference_entry_account_date_idx").on(table.accountId, table.valueDate),
  ],
);

/** Rules used by the matching engine to classify transactions as matched, partial, or unmatched. */
export const matchRules = pgTable(
  "match_rules",
  {
    id: serial("id").primaryKey(),
    ruleId: text("rule_id").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    matchType: text("match_type")
      .$type<"EXACT" | "AMOUNT_DATE" | "COUNTERPARTY" | "FUZZY" | "ML">()
      .notNull(),
    priority: integer("priority").default(100).notNull(),
    amountTolerance: doublePrecision("amount_tolerance").default(0).notNull(),
    dateToleranceDays: integer("date_tolerance_days").default(0).notNull(),
    minimumConfidence: doublePrecision("minimum_confidence").default(0.85).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("match_rule_active_priority_idx").on(table.isActive, table.priority),
  ],
);

/** Unmatched or partially matched items that need analyst triage. */
export const reconciliationBreaks = pgTable(
  "reconciliation_breaks",
  {
    id: serial("id").primaryKey(),
    breakId: text("break_id").notNull().unique(),
    matchId: text("match_id"),
    transactionId: text("transaction_id").notNull(),
    entityId: text("entity_id").notNull(),
    accountId: text("account_id"),
    amount: doublePrecision("amount"),
    currency: text("currency"),
    reasonCode: text("reason_code").notNull(),
    category: text("category"),
    status: text("status")
      .$type<
        | "OPEN"
        | "ASSIGNED"
        | "ESCALATED"
        | "RESOLVED"
        | "CLOSED"
        | "open"
        | "suppressed"
        | "resolved"
      >()
      .default("OPEN")
      .notNull(),
    assignedTo: text("assigned_to").references(() => user.id, {
      onDelete: "set null",
    }),
    priority: integer("priority").default(3).notNull(),
    resolutionNotes: text("resolution_notes"),
    sortOrder: integer("sort_order"),
    priorityLabel: text("priority_label"),
    bank: text("bank"),
    ledgerRef: text("ledger_ref"),
    bankRef: text("bank_ref"),
    source: text("source"),
    counterparty: text("counterparty"),
    ageMinutes: integer("age_minutes"),
    cutoffUtc: text("cutoff_utc"),
    slaMinutes: integer("sla_minutes"),
    confidence: integer("confidence"),
    summary: text("summary"),
    resolvedAt: timestamp("resolved_at"),
    dueAt: timestamp("due_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("recon_break_entity_status_idx").on(table.entityId, table.status),
    index("recon_break_tx_idx").on(table.transactionId),
    index("recon_break_assignee_idx").on(table.assignedTo),
    uniqueIndex("recon_break_break_unique").on(table.breakId),
  ],
);
