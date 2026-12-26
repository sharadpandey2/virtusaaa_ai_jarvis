import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";

/** Limit, threshold and policy rules shown in the risk workspace. */
export const riskPolicies = pgTable("risk_policies", {
  policyId: text("policy_id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  scope: text("scope").notNull(),
  threshold: text("threshold").notNull(),
  current: text("current").notNull(),
  limitBreachPct: doublePrecision("limit_breach_pct").notNull(),
  ruleTarget: text("rule_target").notNull(),
  modelFeature: text("model_feature").notNull(),
  status: text("status").notNull(),
});

/** Counterparty tiers linked to policy POL-TIER-004. */
export const riskCounterpartyTiers = pgTable("risk_counterparty_tiers", {
  counterparty: text("counterparty").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  tier: text("tier").notNull(),
  slaMinutes: integer("sla_minutes").notNull(),
  concentrationPct: doublePrecision("concentration_pct").notNull(),
  secondCheck: boolean("second_check").notNull(),
});

/** Model versions and retraining gate state. */
export const riskModels = pgTable("risk_models", {
  modelVersion: text("model_version").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  modelName: text("model_name").notNull(),
  stage: text("stage").notNull(),
  precision: doublePrecision("precision").notNull(),
  recall: doublePrecision("recall").notNull(),
  prAuc: doublePrecision("pr_auc").notNull(),
  falsePositiveRate: doublePrecision("false_positive_rate").notNull(),
  wapePct: doublePrecision("wape_pct").notNull(),
  mae: doublePrecision("mae").notNull(),
  intervalCoveragePct: integer("interval_coverage_pct").notNull(),
  featureDriftScore: doublePrecision("feature_drift_score").notNull(),
  overrideRatePct: doublePrecision("override_rate_pct").notNull(),
  gateStatus: text("gate_status").notNull(),
  notes: text("notes").notNull(),
});

/** Feature drift monitor rows. */
export const riskFeatureDrift = pgTable("risk_feature_drift", {
  feature: text("feature").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  driftScore: doublePrecision("drift_score").notNull(),
  threshold: doublePrecision("threshold").notNull(),
  status: text("status").notNull(),
  detail: text("detail").notNull(),
});

/** Manual override investigation rows. */
export const riskManualOverrides = pgTable(
  "risk_manual_overrides",
  {
    caseId: text("case_id").notNull(),
    overrideDate: text("override_date").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    modelVersion: text("model_version").notNull(),
    overrideReasonCode: text("override_reason_code").notNull(),
    approverId: text("approver_id").notNull(),
    immutableLogHash: text("immutable_log_hash").notNull(),
  },
  (table) => [primaryKey({ columns: [table.caseId, table.overrideDate] })],
);

/** BCBS 248 intraday snapshots that need reconciliation. */
export const riskBcbsSnapshots = pgTable(
  "risk_bcbs_snapshots",
  {
    snapshotId: text("snapshot_id").notNull(),
    timeUtc: text("time_utc").notNull(),
    account: text("account").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    ledgerBalance: text("ledger_balance").notNull(),
    statementBalance: text("statement_balance").notNull(),
    buffer: text("buffer").notNull(),
    overdraft: text("overdraft").notNull(),
    shortfallMinutes: integer("shortfall_minutes").notNull(),
    reconciled: boolean("reconciled").default(false).notNull(),
  },
  (table) => [primaryKey({ columns: [table.snapshotId, table.timeUtc, table.account] })],
);

/** Shortfall history used by BCBS 248 reporting. */
export const riskShortfallHistory = pgTable(
  "risk_shortfall_history",
  {
    shortfallDate: text("shortfall_date").notNull(),
    account: text("account").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    peakShortfall: text("peak_shortfall").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    cause: text("cause").notNull(),
    overdraftCost: text("overdraft_cost").notNull(),
  },
  (table) => [primaryKey({ columns: [table.shortfallDate, table.account] })],
);

/** Regulatory reporting packs and export state. */
export const riskReportPacks = pgTable("risk_report_packs", {
  packId: text("pack_id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  name: text("name").notNull(),
  audience: text("audience").notNull(),
  period: text("period").notNull(),
  status: text("status").notNull(),
  format: text("format").notNull(),
  exported: boolean("exported").default(false).notNull(),
});

/** Immutable audit and SoD review events. */
export const riskAuditEvents = pgTable("risk_audit_events", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  timeUtc: text("time_utc").notNull(),
  actor: text("actor").notNull(),
  actorType: text("actor_type").notNull(),
  action: text("action").notNull(),
  resource: text("resource").notNull(),
  policyId: text("policy_id").notNull(),
  approverId: text("approver_id").notNull(),
  immutableLogHash: text("immutable_log_hash").notNull(),
  citationIds: jsonb("citation_ids").$type<string[]>().notNull(),
  fundsMovement: boolean("funds_movement").notNull(),
  llmInitiated: boolean("llm_initiated").notNull(),
  rbacOk: boolean("rbac_ok").notNull(),
  sodOk: boolean("sod_ok").notNull(),
  tokenized: boolean("tokenized").notNull(),
  verified: boolean("verified").default(false).notNull(),
});

/** Segregation-of-duties checks. */
export const riskSodChecks = pgTable("risk_sod_checks", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  actor: text("actor").notNull(),
  conflictingRoles: text("conflicting_roles").notNull(),
  detail: text("detail").notNull(),
  status: text("status").notNull(),
});

/** Compliance and BCBS 248 controls shown on the compliance page. */
export const riskComplianceControls = pgTable("risk_compliance_controls", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  framework: text("framework").notNull(),
  requirement: text("requirement").notNull(),
  owner: text("owner").notNull(),
  status: text("status").notNull(),
  lastCheckUtc: text("last_check_utc").notNull(),
});

/** Stress test scenarios and validation state. */
export const riskScenarios = pgTable("risk_scenarios", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  name: text("name").notNull(),
  cluster: text("cluster").notNull(),
  severity: text("severity").notNull(),
  probabilityPct: doublePrecision("probability_pct").notNull(),
  projectedShortfall: text("projected_shortfall").notNull(),
  bufferAfter: text("buffer_after").notNull(),
  overdraftCost: text("overdraft_cost").notNull(),
  bufferReductionTestedPct: doublePrecision("buffer_reduction_tested_pct").notNull(),
  bufferReductionPass: boolean("buffer_reduction_pass").notNull(),
  narrative: text("narrative").notNull(),
  validated: boolean("validated").default(false).notNull(),
});

/** Escalations routed to the Risk Controller for sign-off. */
export const riskEscalations = pgTable("risk_escalations", {
  id: text("id").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  title: text("title").notNull(),
  routedFrom: text("routed_from").notNull(),
  category: text("category").notNull(),
  policyId: text("policy_id").notNull(),
  limitBreachPct: doublePrecision("limit_breach_pct").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").notNull(),
  requestedBy: text("requested_by").notNull(),
  detail: text("detail").notNull(),
  status: text("status").notNull(),
  approverId: text("approver_id"),
});

/** Root cause correlation chain steps shown on the exposure page. */
export const riskRootCauseSteps = pgTable("risk_root_cause_steps", {
  stage: text("stage").primaryKey(),
  sortOrder: integer("sort_order").default(0).notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  tone: text("tone").notNull(),
});
