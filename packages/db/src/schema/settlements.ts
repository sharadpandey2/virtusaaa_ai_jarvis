import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";

/** Cut-off queue items shown on the settlements workspace. */
export const settlementQueueItems = pgTable("settlement_queue_items", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  railType: text("rail_type").notNull(),
  rail: text("rail").notNull(),
  counterparty: text("counterparty").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").notNull(),
  instructionType: text("instruction_type").notNull(),
  cutoffUtc: text("cutoff_utc").notNull(),
  slaMinutes: integer("sla_minutes").notNull(),
  status: text("status").notNull(),
  flagged: boolean("flagged").default(false).notNull(),
});

/** Dual-control payment releases awaiting approval or already released. */
export const settlementReleases = pgTable("settlement_releases", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  rail: text("rail").notNull(),
  counterparty: text("counterparty").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").notNull(),
  cutoffUtc: text("cutoff_utc").notNull(),
  status: text("status").notNull(),
});

/** Upstream failures that delay or block settlement. */
export const settlementUpstreamFailures = pgTable("settlement_upstream_failures", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  category: text("category").notNull(),
  source: text("source").notNull(),
  reference: text("reference").notNull(),
  account: text("account").notNull(),
  accountType: text("account_type").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").notNull(),
  reportedUtc: text("reported_utc").notNull(),
  delayMinutes: integer("delay_minutes").notNull(),
  downstreamBreak: text("downstream_break").notNull(),
  detail: text("detail").notNull(),
  nextStep: text("next_step").notNull(),
  status: text("status").notNull(),
});

/** Triage disposition decisions for anomalies found in settlement flows. */
export const settlementDispositions = pgTable("settlement_dispositions", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  anomalyType: text("anomaly_type").notNull(),
  reference: text("reference").notNull(),
  counterparty: text("counterparty").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").notNull(),
  modelScore: doublePrecision("model_score").notNull(),
  modelReason: text("model_reason").notNull(),
  suggestedDisposition: text("suggested_disposition").notNull(),
  suggestedTeam: text("suggested_team").notNull(),
  status: text("status").notNull(),
  assignedTeam: text("assigned_team").notNull(),
});

/** Remediation actions with dual sign-off state. */
export const settlementRemediations = pgTable("settlement_remediations", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  actionType: text("action_type").notNull(),
  reference: text("reference").notNull(),
  counterparty: text("counterparty").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").notNull(),
  description: text("description").notNull(),
  requiredRole: text("required_role").notNull(),
  status: text("status").notNull(),
  firstSigner: text("first_signer"),
  firstSignerId: text("first_signer_id"),
  secondSigner: text("second_signer"),
  secondSignerId: text("second_signer_id"),
});

/** Evidence-backed copilot claims awaiting verification. */
export const settlementEvidenceClaims = pgTable("settlement_evidence_claims", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  briefingId: text("briefing_id").notNull(),
  briefingTitle: text("briefing_title").notNull(),
  caseReference: text("case_reference").notNull(),
  claim: text("claim").notNull(),
  conclusion: text("conclusion").notNull(),
  status: text("status").notNull(),
  reasonCode: text("reason_code"),
});

/** Source references attached to an evidence claim. */
export const settlementEvidenceReferences = pgTable(
  "settlement_evidence_references",
  {
    claimId: text("claim_id")
      .notNull()
      .references(() => settlementEvidenceClaims.id, { onDelete: "cascade" }),
    id: text("id").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    standard: text("standard").notNull(),
    source: text("source").notNull(),
    excerpt: text("excerpt").notNull(),
    matchesClaim: boolean("matches_claim").notNull(),
  },
  (table) => [primaryKey({ columns: [table.claimId, table.id] })],
);

/** Recorded evidence resolution decisions. */
export const settlementEvidenceResolutions = pgTable("settlement_evidence_resolutions", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  claimId: text("claim_id").notNull(),
  status: text("status").notNull(),
  reasonCode: text("reason_code").notNull(),
  recordedAt: text("recorded_at").notNull(),
});

/** Payment instructions and their release state. */
export const settlementPayments = pgTable("settlement_payments", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  rail: text("rail").notNull(),
  beneficiary: text("beneficiary").notNull(),
  corridor: text("corridor").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").notNull(),
  valueDate: text("value_date").notNull(),
  status: text("status").notNull(),
});

/** Corridor sweeps that rebalance liquidity between accounts. */
export const settlementCorridorSweeps = pgTable("settlement_corridor_sweeps", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  corridor: text("corridor").notNull(),
  sourceAccount: text("source_account").notNull(),
  targetAccount: text("target_account").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").notNull(),
  status: text("status").notNull(),
});

/** Counterparty pattern feedback tags proposed, applied, or rejected. */
export const settlementPatternTags = pgTable("settlement_pattern_tags", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  counterparty: text("counterparty").notNull(),
  rail: text("rail").notNull(),
  patternType: text("pattern_type").notNull(),
  observation: text("observation").notNull(),
  averageLagMinutes: integer("average_lag_minutes").notNull(),
  occurrences: integer("occurrences").notNull(),
  proposedChange: text("proposed_change").notNull(),
  currentValue: text("current_value").notNull(),
  proposedValue: text("proposed_value").notNull(),
  status: text("status").notNull(),
});
