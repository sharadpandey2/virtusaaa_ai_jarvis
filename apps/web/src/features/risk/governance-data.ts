export type PolicyCategory =
  | "Liquidity Buffer"
  | "Overdraft Limit"
  | "Concentration Limit"
  | "Counterparty Tier"
  | "SLA Threshold";

export interface PolicyRule {
  policyId: string;
  name: string;
  category: PolicyCategory;
  scope: string;
  threshold: string;
  current: string;
  limitBreachPct: number;
  ruleTarget: string;
  modelFeature: string;
  status: "active" | "breached" | "pending_approval";
}

export const POLICY_RULES: PolicyRule[] = [
  {
    policyId: "POL-BUF-001",
    name: "USD Nostro intraday buffer floor",
    category: "Liquidity Buffer",
    scope: "NOSTRO-USD-0014 / JPMorgan Chase NY",
    threshold: "USD 25.00M",
    current: "USD 22.40M",
    limitBreachPct: 10.4,
    ruleTarget: "Block releases above USD 3.0M when buffer < floor",
    modelFeature: "buffer_utilisation_pct",
    status: "breached",
  },
  {
    policyId: "POL-OVD-014",
    name: "Intraday overdraft line",
    category: "Overdraft Limit",
    scope: "NOSTRO-USD-0014 / JPMorgan Chase NY",
    threshold: "USD 15.00M",
    current: "USD 17.20M",
    limitBreachPct: 14.7,
    ruleTarget: "Route to Risk Controller, escalate after 5 minutes",
    modelFeature: "od_utilisation_pct",
    status: "breached",
  },
  {
    policyId: "POL-CON-022",
    name: "Single counterparty concentration cap",
    category: "Concentration Limit",
    scope: "Clearstream Banking / DvP cash legs",
    threshold: "18.0% of daily flow",
    current: "21.3% of daily flow",
    limitBreachPct: 18.3,
    ruleTarget: "Split leg or require Treasury Manager approval",
    modelFeature: "counterparty_share_pct",
    status: "breached",
  },
  {
    policyId: "POL-TIER-004",
    name: "Counterparty risk tier table",
    category: "Counterparty Tier",
    scope: "All settlement counterparties",
    threshold: "Tier 1: 10m lock, Tier 2: 25m, Tier 3: 45m",
    current: "Tier 1: 7 names, Tier 2: 12 names, Tier 3: 9 names",
    limitBreachPct: 0,
    ruleTarget: "Tier drives SLA timer and mandatory second check",
    modelFeature: "counterparty_tier_score",
    status: "active",
  },
  {
    policyId: "POL-SLA-007",
    name: "Cut-off escalation threshold",
    category: "SLA Threshold",
    scope: "RTGS, SWIFT and local rails",
    threshold: "Escalate at T-30 min, block new instructions at T-10 min",
    current: "Escalate at T-20 min, block at T-5 min",
    limitBreachPct: 33.3,
    ruleTarget: "Deterministic timer feeds queue priority flag",
    modelFeature: "minutes_to_cutoff",
    status: "pending_approval",
  },
];

export const COUNTERPARTY_TIERS: Array<{
  counterparty: string;
  tier: "Tier 1" | "Tier 2" | "Tier 3";
  slaMinutes: number;
  concentrationPct: number;
  secondCheck: boolean;
}> = [
  { counterparty: "Clearstream Banking", tier: "Tier 1", slaMinutes: 10, concentrationPct: 21.3, secondCheck: true },
  { counterparty: "JPMorgan Chase NY", tier: "Tier 1", slaMinutes: 10, concentrationPct: 14.8, secondCheck: true },
  { counterparty: "BNP Paribas Paris", tier: "Tier 1", slaMinutes: 10, concentrationPct: 11.2, secondCheck: true },
  { counterparty: "Deutsche Bank Frankfurt", tier: "Tier 2", slaMinutes: 25, concentrationPct: 9.6, secondCheck: false },
  { counterparty: "Barclays London", tier: "Tier 2", slaMinutes: 25, concentrationPct: 7.4, secondCheck: false },
  { counterparty: "Apex Clearing UK", tier: "Tier 3", slaMinutes: 45, concentrationPct: 4.1, secondCheck: false },
];

export interface ModelEvaluation {
  modelVersion: string;
  modelName: string;
  stage: "production" | "challenger" | "retired";
  precision: number;
  recall: number;
  prAuc: number;
  falsePositiveRate: number;
  wapePct: number;
  mae: number;
  intervalCoveragePct: number;
  featureDriftScore: number;
  overrideRatePct: number;
  gateStatus: "approved" | "pending_review" | "blocked";
  notes: string;
}

export const MODEL_EVALUATIONS: ModelEvaluation[] = [
  {
    modelVersion: "anom-xgb-v2.4.1",
    modelName: "Anomaly classifier",
    stage: "production",
    precision: 0.91,
    recall: 0.87,
    prAuc: 0.89,
    falsePositiveRate: 0.042,
    wapePct: 6.8,
    mae: 0.41,
    intervalCoveragePct: 92,
    featureDriftScore: 0.11,
    overrideRatePct: 3.2,
    gateStatus: "approved",
    notes: "Current production baseline. Drift and override rate stay inside limits.",
  },
  {
    modelVersion: "anom-xgb-v2.5.0-rc1",
    modelName: "Anomaly classifier (retrain)",
    stage: "challenger",
    precision: 0.93,
    recall: 0.9,
    prAuc: 0.92,
    falsePositiveRate: 0.031,
    wapePct: 6.1,
    mae: 0.37,
    intervalCoveragePct: 94,
    featureDriftScore: 0.18,
    overrideRatePct: 4.0,
    gateStatus: "pending_review",
    notes: "Retrained on 90 days of labelled breaks plus new holiday labels.",
  },
  {
    modelVersion: "liq-forecast-v1.9.0",
    modelName: "Intraday balance forecast",
    stage: "production",
    precision: 0.88,
    recall: 0.85,
    prAuc: 0.86,
    falsePositiveRate: 0.055,
    wapePct: 4.2,
    mae: 1.12,
    intervalCoveragePct: 89,
    featureDriftScore: 0.27,
    overrideRatePct: 9.6,
    gateStatus: "blocked",
    notes: "Feature drift on payment batch latency. Override rate is above the 8% limit.",
  },
];

export const FEATURE_DRIFT: Array<{
  feature: string;
  driftScore: number;
  threshold: number;
  status: "stable" | "watch" | "breach";
  detail: string;
}> = [
  { feature: "payment_batch_latency", driftScore: 0.31, threshold: 0.2, status: "breach", detail: "ERP batch sync runs 26.5s slower than training window." },
  { feature: "cutoff_minutes_remaining", driftScore: 0.22, threshold: 0.2, status: "watch", detail: "More month-end instructions arrive near cut-off." },
  { feature: "counterparty_share_pct", driftScore: 0.16, threshold: 0.2, status: "stable", detail: "Within the training distribution." },
  { feature: "holiday_flag", driftScore: 0.14, threshold: 0.2, status: "stable", detail: "New holiday labels added in challenger set." },
];

export const MANUAL_OVERRIDES: Array<{
  caseId: string;
  modelVersion: string;
  overrideReasonCode: string;
  approverId: string;
  immutableLogHash: string;
  date: string;
}> = [
  { caseId: "DSP-502", modelVersion: "liq-forecast-v1.9.0", overrideReasonCode: "OR-02 Known ERP batch lag", approverId: "APR-RISK-004", immutableLogHash: "9f2c…a41e", date: "2026-12-22 14:18 UTC" },
  { caseId: "DSP-504", modelVersion: "liq-forecast-v1.9.0", overrideReasonCode: "OR-05 Month-end cut-off quirk", approverId: "APR-RISK-004", immutableLogHash: "7b1d…c903", date: "2026-12-22 13:52 UTC" },
  { caseId: "DSP-501", modelVersion: "anom-xgb-v2.4.1", overrideReasonCode: "OR-01 Duplicate confirmed by operator", approverId: "APR-RISK-002", immutableLogHash: "c30a…5f77", date: "2026-12-22 13:10 UTC" },
];

export const BCBS_SNAPSHOTS: Array<{
  snapshotId: string;
  timeUtc: string;
  account: string;
  ledgerBalance: string;
  statementBalance: string;
  buffer: string;
  overdraft: string;
  shortfallMinutes: number;
  reconciled: boolean;
}> = [
  { snapshotId: "SNAP-1400", timeUtc: "14:00 UTC", account: "NOSTRO-USD-0014", ledgerBalance: "USD 42.50M", statementBalance: "USD 37.50M", buffer: "USD 2.50M", overdraft: "USD 0.00", shortfallMinutes: 15, reconciled: false },
  { snapshotId: "SNAP-1330", timeUtc: "13:30 UTC", account: "NOSTRO-USD-0014", ledgerBalance: "USD 42.50M", statementBalance: "USD 42.50M", buffer: "USD 7.50M", overdraft: "USD 0.00", shortfallMinutes: 0, reconciled: true },
  { snapshotId: "SNAP-1400", timeUtc: "14:00 UTC", account: "NOSTRO-EUR-0089", ledgerBalance: "EUR 18.20M", statementBalance: "EUR 17.00M", buffer: "EUR 4.80M", overdraft: "EUR 0.00", shortfallMinutes: 0, reconciled: false },
  { snapshotId: "SNAP-1400", timeUtc: "14:00 UTC", account: "NOSTRO-GBP-0032", ledgerBalance: "GBP 13.90M", statementBalance: "GBP 13.60M", buffer: "GBP 3.60M", overdraft: "GBP 0.00", shortfallMinutes: 0, reconciled: true },
];

export const SHORTFALL_HISTORY: Array<{
  date: string;
  account: string;
  peakShortfall: string;
  durationMinutes: number;
  cause: string;
  overdraftCost: string;
}> = [
  { date: "2026-12-22", account: "NOSTRO-USD-0014", peakShortfall: "USD 5.00M", durationMinutes: 37, cause: "Custodian DvP hold CS-88412", overdraftCost: "USD 4,200" },
  { date: "2026-12-18", account: "NOSTRO-EUR-0089", peakShortfall: "EUR 1.80M", durationMinutes: 22, cause: "Late funding release", overdraftCost: "EUR 1,150" },
  { date: "2026-12-15", account: "NOSTRO-USD-0014", peakShortfall: "USD 3.20M", durationMinutes: 18, cause: "Duplicate payment recall delay", overdraftCost: "USD 1,900" },
];

export const REPORT_PACKS: Array<{
  packId: string;
  name: string;
  audience: string;
  period: string;
  status: "ready" | "needs_reconciliation";
  format: string;
}> = [
  { packId: "BCBS-248-2026-12-22", name: "Daily intraday liquidity snapshot pack", audience: "Internal Asset & Liability Committee", period: "2026-12-22", status: "needs_reconciliation", format: "PDF + CSV" },
  { packId: "BCBS-248-WEEK-51", name: "Weekly shortfall history pack", audience: "Supervisory reporting", period: "2026-12-14 to 2026-12-20", status: "ready", format: "PDF + XLSX" },
  { packId: "PENALTY-2026-12", name: "Penalty and overdraft exposure pack", audience: "Group Risk Committee", period: "2026-12-01 to 2026-12-22", status: "ready", format: "PDF" },
];

export interface AuditReviewEvent {
  id: string;
  timeUtc: string;
  actor: string;
  actorType: "human" | "llm" | "service";
  action: string;
  resource: string;
  policyId: string;
  approverId: string;
  immutableLogHash: string;
  citationIds: string[];
  fundsMovement: boolean;
  llmInitiated: boolean;
  rbacOk: boolean;
  sodOk: boolean;
  tokenized: boolean;
}

export const AUDIT_REVIEW_EVENTS: AuditReviewEvent[] = [
  {
    id: "EVT-9101",
    timeUtc: "14:22:10 UTC",
    actor: "demo.settle@example.com",
    actorType: "human",
    action: "Submitted remediation REM-603 for approval",
    resource: "REM-603 / PAY-7104",
    policyId: "POL-OVD-014",
    approverId: "APR-OPS-011",
    immutableLogHash: "a84f…19c2",
    citationIds: ["pacs.008 #1", "pacs.008 #2"],
    fundsMovement: false,
    llmInitiated: false,
    rbacOk: true,
    sodOk: true,
    tokenized: true,
  },
  {
    id: "EVT-9102",
    timeUtc: "14:20:03 UTC",
    actor: "copilot-llm",
    actorType: "llm",
    action: "Drafted shortfall briefing BRF-9001",
    resource: "EXC-2041",
    policyId: "POL-BUF-001",
    approverId: "none (draft only)",
    immutableLogHash: "52cd…8be0",
    citationIds: ["MT942 14:05", "Ledger 14:00", "camt.054 CS-88412"],
    fundsMovement: false,
    llmInitiated: false,
    rbacOk: true,
    sodOk: true,
    tokenized: true,
  },
  {
    id: "EVT-9103",
    timeUtc: "14:12:41 UTC",
    actor: "APR-RISK-004",
    actorType: "human",
    action: "Approved governance waiver on cut-off SLA POL-SLA-007",
    resource: "POL-SLA-007",
    policyId: "POL-SLA-007",
    approverId: "APR-RISK-004",
    immutableLogHash: "f019…7d33",
    citationIds: ["Queue Q-8801", "SLA log 13:55"],
    fundsMovement: false,
    llmInitiated: false,
    rbacOk: true,
    sodOk: true,
    tokenized: true,
  },
  {
    id: "EVT-9104",
    timeUtc: "13:58:17 UTC",
    actor: "APR-OPS-002",
    actorType: "human",
    action: "Recorded first sign-off on funding escalation REM-604",
    resource: "REM-604 / FND-7720",
    policyId: "POL-OVD-014",
    approverId: "APR-OPS-002",
    immutableLogHash: "3ce4…22a7",
    citationIds: [],
    fundsMovement: false,
    llmInitiated: false,
    rbacOk: true,
    sodOk: false,
    tokenized: true,
  },
];

export const SOD_CHECKS: Array<{
  id: string;
  actor: string;
  conflictingRoles: string;
  detail: string;
  status: "clear" | "conflict";
}> = [
  { id: "SOD-01", actor: "demo.settle@example.com", conflictingRoles: "Initiator / Approver", detail: "Same actor cannot give both sign-offs on one remediation action.", status: "clear" },
  { id: "SOD-02", actor: "APR-OPS-002", conflictingRoles: "Preparer / First sign-off", detail: "EVT-9104 shows the preparer also recorded the first sign-off.", status: "conflict" },
  { id: "SOD-03", actor: "copilot-llm", conflictingRoles: "Execution / Approval", detail: "LLM has no funds-movement permission in any policy.", status: "clear" },
  { id: "SOD-04", actor: "APR-RISK-004", conflictingRoles: "Risk Controller", detail: "Independent of Treasury and Settlements. No self-approval found.", status: "clear" },
];

export const SCENARIOS: Array<{
  id: string;
  name: string;
  cluster: "Counterparty Outage" | "Cut-off Cascade" | "Market-Stress Crunch";
  severity: "high" | "critical";
  probabilityPct: number;
  projectedShortfall: string;
  bufferAfter: string;
  overdraftCost: string;
  bufferReductionTestedPct: number;
  bufferReductionPass: boolean;
  narrative: string;
}> = [
  {
    id: "SCN-01",
    name: "Clearstream outage across USD DvP legs",
    cluster: "Counterparty Outage",
    severity: "critical",
    probabilityPct: 12,
    projectedShortfall: "USD 18.50M",
    bufferAfter: "USD -6.10M",
    overdraftCost: "USD 42,000 per hour",
    bufferReductionTestedPct: 10,
    bufferReductionPass: false,
    narrative: "A Tier 1 custodian outage blocks DvP cash legs for 3 hours. Four Nostro accounts breach the buffer floor.",
  },
  {
    id: "SCN-02",
    name: "CHAPS and TARGET2 cut-off cascade",
    cluster: "Cut-off Cascade",
    severity: "high",
    probabilityPct: 21,
    projectedShortfall: "GBP 6.20M",
    bufferAfter: "GBP 1.10M",
    overdraftCost: "GBP 9,500 per hour",
    bufferReductionTestedPct: 10,
    bufferReductionPass: true,
    narrative: "Month-end payment surge pushes 14 instructions past the SLA window. The buffer absorbs the gap.",
  },
  {
    id: "SCN-03",
    name: "Rates shock with repo market freeze",
    cluster: "Market-Stress Crunch",
    severity: "critical",
    probabilityPct: 8,
    projectedShortfall: "USD 31.00M",
    bufferAfter: "USD -12.40M",
    overdraftCost: "USD 88,000 per hour",
    bufferReductionTestedPct: 15,
    bufferReductionPass: false,
    narrative: "Repo funding is unavailable for 4 hours while collateral values drop. Intraday buffers drain fast.",
  },
];

export interface EscalationCase {
  id: string;
  title: string;
  routedFrom: "Treasury" | "Settlements";
  category: "High-severity" | "Policy breach" | "Duplicate pattern" | "Governance waiver";
  policyId: string;
  limitBreachPct: number;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  requestedBy: string;
  detail: string;
  status: "pending" | "approved" | "rejected" | "waiver_granted";
  approverId: string | null;
}

export const ESCALATION_CASES: EscalationCase[] = [
  {
    id: "ESC-1101",
    title: "USD Nostro overdraft limit breach",
    routedFrom: "Treasury",
    category: "Policy breach",
    policyId: "POL-OVD-014",
    limitBreachPct: 14.7,
    amount: 17_200_000,
    currency: "USD",
    requestedBy: "Liquidity Manager",
    detail: "Intraday overdraft reached USD 17.20M against a USD 15.00M limit after the custodian hold. Treasury asks to keep the line open until the DvP leg settles.",
    status: "pending",
    approverId: null,
  },
  {
    id: "ESC-1102",
    title: "Repeat duplicate payment pattern — Deutsche Bank",
    routedFrom: "Settlements",
    category: "Duplicate pattern",
    policyId: "POL-CON-022",
    limitBreachPct: 0,
    amount: 2_400_000,
    currency: "EUR",
    requestedBy: "Treasury Operations Specialist",
    detail: "Third duplicate SWIFT MT103 to this counterparty in 30 days. Settlements asks for permanent second-check on all EUR payments to this beneficiary.",
    status: "pending",
    approverId: null,
  },
  {
    id: "ESC-1103",
    title: "Cut-off SLA temporary waiver",
    routedFrom: "Settlements",
    category: "Governance waiver",
    policyId: "POL-SLA-007",
    limitBreachPct: 33.3,
    amount: 350_000,
    currency: "GBP",
    requestedBy: "Treasury Operations Specialist",
    detail: "Month-end volume makes the new T-30 escalation threshold impossible for 2 days. Operations asks for a temporary T-20 threshold.",
    status: "pending",
    approverId: null,
  },
  {
    id: "ESC-1104",
    title: "High-severity shortfall exception EXC-2041",
    routedFrom: "Treasury",
    category: "High-severity",
    policyId: "POL-BUF-001",
    limitBreachPct: 10.4,
    amount: 5_000_000,
    currency: "USD",
    requestedBy: "Liquidity Manager",
    detail: "USD 5.00M Nostro shortfall. Treasury asks for closure after the custodian confirms the new settlement time.",
    status: "approved",
    approverId: "APR-RISK-002",
  },
];
