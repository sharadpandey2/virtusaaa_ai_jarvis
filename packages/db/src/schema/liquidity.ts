import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  vector,
} from "drizzle-orm/pg-core";

export const cashTransactions = pgTable(
  "cash_transactions",
  {
    id: serial("id").primaryKey(),
    transactionId: text("transaction_id").notNull().unique(),
    entityId: text("entity_id").notNull(),
    accountId: text("account_id").notNull(),
    amount: doublePrecision("amount").notNull(),
    currency: text("currency").notNull(),
    direction: text("direction").notNull(),
    valueDate: text("value_date").notNull(),
    counterparty: text("counterparty"),
    sourceFormat: text("source_format").notNull(),
    encryptedPayload: jsonb("encrypted_payload"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("cash_tx_entity_idx").on(table.entityId),
    index("cash_tx_account_idx").on(table.accountId),
  ],
);

export const reconciliationMatches = pgTable(
  "reconciliation_matches",
  {
    id: serial("id").primaryKey(),
    matchId: text("match_id").notNull().unique(),
    transactionId: text("transaction_id").notNull(),
    matchedReference: text("matched_reference"),
    status: text("status").notNull(),
    confidence: doublePrecision("confidence").notNull(),
    sortOrder: integer("sort_order"),
    action: text("action"),
    candidateRef: text("candidate_ref"),
    amountText: text("amount_text"),
    detail: text("detail"),
    note: text("note"),
    timeUtc: text("time_utc"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("recon_tx_idx").on(table.transactionId)],
);

export const anomalyAssessments = pgTable(
  "anomaly_assessments",
  {
    id: serial("id").primaryKey(),
    transactionId: text("transaction_id").notNull(),
    entityId: text("entity_id").notNull(),
    isAnomaly: boolean("is_anomaly").notNull(),
    anomalyScore: doublePrecision("anomaly_score").notNull(),
    normalizedRisk: doublePrecision("normalized_risk").notNull(),
    reasonCodes: jsonb("reason_codes").$type<string[]>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("anomaly_entity_idx").on(table.entityId)],
);

export const liquidityForecasts = pgTable(
  "liquidity_forecasts",
  {
    id: serial("id").primaryKey(),
    accountId: text("account_id").notNull(),
    currency: text("currency").notNull(),
    horizonHours: integer("horizon_hours").notNull(),
    minProjectedBalance: doublePrecision("min_projected_balance").notNull(),
    breachProbability: doublePrecision("breach_probability").notNull(),
    forecasts: jsonb("forecasts").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("forecast_account_idx").on(table.accountId)],
);

export const alertCases = pgTable(
  "alert_cases",
  {
    id: serial("id").primaryKey(),
    caseId: text("case_id").notNull().unique(),
    entityId: text("entity_id").notNull(),
    severity: text("severity").notNull(),
    category: text("category").notNull(),
    status: text("status").default("OPEN").notNull(),
    summary: text("summary").notNull(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("alert_case_entity_idx").on(table.entityId),
    index("alert_case_status_idx").on(table.status),
  ],
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: serial("id").primaryKey(),
    eventId: text("event_id").notNull().unique(),
    actorId: text("actor_id").notNull(),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    payloadHash: text("payload_hash").notNull(),
    previousHash: text("previous_hash").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("audit_resource_idx").on(table.resourceType, table.resourceId)],
);

export const sopDocuments = pgTable("sop_documents", {
  id: serial("id").primaryKey(),
  sopId: text("sop_id").notNull().unique(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  embedding: vector("embedding", { dimensions: 384 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
