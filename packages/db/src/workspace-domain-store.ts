import { Pool, type PoolClient } from "pg";

export type DomainWorkspace = "settlements" | "reconciliation" | "risk";

interface QueueItem {
  id: string;
  railType: string;
  rail: string;
  counterparty: string;
  amount: number;
  currency: string;
  instructionType: string;
  cutoffUtc: string;
  slaMinutes: number;
  status: string;
}

interface ReleaseItem {
  id: string;
  rail: string;
  counterparty: string;
  amount: number;
  currency: string;
  cutoffUtc: string;
  status: string;
}

interface PaymentInstruction {
  id: string;
  rail: string;
  beneficiary: string;
  corridor: string;
  amount: number;
  currency: string;
  valueDate: string;
  status: string;
}

interface CorridorSweep {
  id: string;
  corridor: string;
  sourceAccount: string;
  targetAccount: string;
  amount: number;
  currency: string;
  status: string;
}

interface UpstreamFailure {
  id: string;
  category: string;
  source: string;
  reference: string;
  account: string;
  accountType: string;
  amount: number;
  currency: string;
  reportedUtc: string;
  delayMinutes: number;
  downstreamBreak: string;
  detail: string;
  nextStep: string;
  status: string;
}

interface DispositionItem {
  id: string;
  anomalyType: string;
  reference: string;
  counterparty: string;
  amount: number;
  currency: string;
  modelScore: number;
  modelReason: string;
  suggestedDisposition: string;
  suggestedTeam: string;
  status: string;
  assignedTeam: string;
}

interface RemediationAction {
  id: string;
  actionType: string;
  reference: string;
  counterparty: string;
  amount: number;
  currency: string;
  description: string;
  requiredRole: string;
  status: string;
  firstSigner: string | null;
  firstSignerId?: string | null;
  secondSigner: string | null;
  secondSignerId?: string | null;
}

interface EvidenceReference {
  id: string;
  standard: string;
  source: string;
  excerpt: string;
  matchesClaim: boolean;
}

interface EvidenceClaim {
  id: string;
  briefingId: string;
  briefingTitle: string;
  caseReference: string;
  claim: string;
  conclusion: string;
  references: EvidenceReference[];
  status: string;
  reasonCode: string | null;
}

interface EvidenceResolution {
  id: string;
  claimId: string;
  status: string;
  reasonCode: string;
  recordedAt: string;
}

interface PatternTag {
  id: string;
  counterparty: string;
  rail: string;
  patternType: string;
  observation: string;
  averageLagMinutes: number;
  occurrences: number;
  proposedChange: string;
  currentValue: string;
  proposedValue: string;
  status: string;
}

interface SettlementsStateData {
  queue: QueueItem[];
  releases: ReleaseItem[];
  payments: PaymentInstruction[];
  sweeps: CorridorSweep[];
  flaggedQueueIds: string[];
  failures: UpstreamFailure[];
  dispositions: DispositionItem[];
  remediations: RemediationAction[];
  evidenceClaims: EvidenceClaim[];
  evidenceLog: EvidenceResolution[];
  patternTags: PatternTag[];
}

interface BreakQueueItem {
  id: string;
  priority: string;
  category: string;
  account: string;
  bank: string;
  currency: string;
  amount: number;
  ledgerRef: string;
  bankRef: string;
  source: string;
  counterparty: string;
  ageMinutes: number;
  cutoffUtc: string;
  slaMinutes: number;
  confidence: number;
  summary: string;
  status: string;
}

interface ResolutionEntry {
  id: string;
  breakId: string;
  action: string;
  detail: string;
  note: string;
  timeUtc: string;
}

interface AnalystDecision {
  id: string;
  breakId: string;
  modelSuggestion: string;
  analystDecision: string;
  outcome: string;
  analyst: string;
  timestampUtc: string;
  note: string;
}

interface RetrainingCandidate {
  id: string;
  model: string;
  change: string;
  samples: number;
  expectedImpact: string;
  status: string;
}

interface PolicyRule {
  policyId: string;
  name: string;
  category: string;
  scope: string;
  threshold: string;
  current: string;
  limitBreachPct: number;
  ruleTarget: string;
  modelFeature: string;
  status: string;
}

interface CounterpartyTier {
  counterparty: string;
  tier: string;
  slaMinutes: number;
  concentrationPct: number;
  secondCheck: boolean;
}

interface ModelEvaluation {
  modelVersion: string;
  modelName: string;
  stage: string;
  precision: number;
  recall: number;
  prAuc: number;
  falsePositiveRate: number;
  wapePct: number;
  mae: number;
  intervalCoveragePct: number;
  featureDriftScore: number;
  overrideRatePct: number;
  gateStatus: string;
  notes: string;
}

interface FeatureDriftRow {
  feature: string;
  driftScore: number;
  threshold: number;
  status: string;
  detail: string;
}

interface ManualOverride {
  caseId: string;
  modelVersion: string;
  overrideReasonCode: string;
  approverId: string;
  immutableLogHash: string;
  date: string;
}

interface BcbsSnapshot {
  snapshotId: string;
  timeUtc: string;
  account: string;
  ledgerBalance: string;
  statementBalance: string;
  buffer: string;
  overdraft: string;
  shortfallMinutes: number;
  reconciled: boolean;
}

interface ShortfallRow {
  date: string;
  account: string;
  peakShortfall: string;
  durationMinutes: number;
  cause: string;
  overdraftCost: string;
}

interface ReportPack {
  packId: string;
  name: string;
  audience: string;
  period: string;
  status: string;
  format: string;
}

interface AuditReviewEvent {
  id: string;
  timeUtc: string;
  actor: string;
  actorType: string;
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

interface SodCheck {
  id: string;
  actor: string;
  conflictingRoles: string;
  detail: string;
  status: string;
}

interface ComplianceControl {
  id: string;
  framework: string;
  requirement: string;
  owner: string;
  status: string;
  lastCheckUtc: string;
}

interface Scenario {
  id: string;
  name: string;
  cluster: string;
  severity: string;
  probabilityPct: number;
  projectedShortfall: string;
  bufferAfter: string;
  overdraftCost: string;
  bufferReductionTestedPct: number;
  bufferReductionPass: boolean;
  narrative: string;
}

interface EscalationCase {
  id: string;
  title: string;
  routedFrom: string;
  category: string;
  policyId: string;
  limitBreachPct: number;
  amount: number;
  currency: string;
  requestedBy: string;
  detail: string;
  status: string;
  approverId: string | null;
}

interface RootCauseStep {
  stage: string;
  title: string;
  detail: string;
  tone: string;
}

interface RiskStateData {
  policies: PolicyRule[];
  counterpartyTiers: CounterpartyTier[];
  models: ModelEvaluation[];
  featureDrift: FeatureDriftRow[];
  manualOverrides: ManualOverride[];
  snapshots: BcbsSnapshot[];
  shortfallHistory: ShortfallRow[];
  reportPacks: ReportPack[];
  exportedPackIds: string[];
  auditEvents: AuditReviewEvent[];
  verifiedEventIds: string[];
  sodChecks: SodCheck[];
  complianceControls: ComplianceControl[];
  scenarios: Scenario[];
  validatedScenarioIds: string[];
  escalations: EscalationCase[];
  rootCauseSteps: RootCauseStep[];
}

interface ReconciliationStateData {
  breakQueue: BreakQueueItem[];
  resolutions: ResolutionEntry[];
  resolvedBreaks: string[];
  decisions: AnalystDecision[];
  retrainingCandidates: RetrainingCandidate[];
  feedbackCaptured: number;
  sentDraftIds: string[];
  draftEdits: Record<string, string>;
}

export interface DomainWorkspaceSnapshot<T> {
  state: T;
  updatedAt: string;
}

interface StoreGlobal {
  __cashLiquidityDomainPool?: Pool;
  __cashLiquidityDomainTables?: Promise<void>;
}

const storeGlobal = globalThis as unknown as StoreGlobal;

function getPool(): Pool {
  if (!storeGlobal.__cashLiquidityDomainPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set. Add it to the project .env.local file.");
    }
    storeGlobal.__cashLiquidityDomainPool = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10_000,
    });
  }
  return storeGlobal.__cashLiquidityDomainPool;
}

const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS workspace_states (
    workspace text PRIMARY KEY,
    state jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS workspace_storage_modes (
    workspace text PRIMARY KEY,
    mode text NOT NULL DEFAULT 'domain',
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS workspace_states_backups (
    id text PRIMARY KEY,
    workspace text NOT NULL,
    state jsonb NOT NULL,
    legacy_updated_at timestamptz,
    backed_up_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_queue_items (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    rail_type text NOT NULL,
    rail text NOT NULL,
    counterparty text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    instruction_type text NOT NULL,
    cutoff_utc text NOT NULL,
    sla_minutes integer NOT NULL,
    status text NOT NULL,
    flagged boolean NOT NULL DEFAULT false
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_releases (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    rail text NOT NULL,
    counterparty text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    cutoff_utc text NOT NULL,
    status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_upstream_failures (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    category text NOT NULL,
    source text NOT NULL,
    reference text NOT NULL,
    account text NOT NULL,
    account_type text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    reported_utc text NOT NULL,
    delay_minutes integer NOT NULL,
    downstream_break text NOT NULL,
    detail text NOT NULL,
    next_step text NOT NULL,
    status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_dispositions (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    anomaly_type text NOT NULL,
    reference text NOT NULL,
    counterparty text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    model_score double precision NOT NULL,
    model_reason text NOT NULL,
    suggested_disposition text NOT NULL,
    suggested_team text NOT NULL,
    status text NOT NULL,
    assigned_team text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_remediations (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    action_type text NOT NULL,
    reference text NOT NULL,
    counterparty text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    description text NOT NULL,
    required_role text NOT NULL,
    status text NOT NULL,
    first_signer text,
    first_signer_id text,
    second_signer text,
    second_signer_id text
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_evidence_claims (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    briefing_id text NOT NULL,
    briefing_title text NOT NULL,
    case_reference text NOT NULL,
    claim text NOT NULL,
    conclusion text NOT NULL,
    status text NOT NULL,
    reason_code text
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_evidence_references (
    claim_id text NOT NULL REFERENCES settlement_evidence_claims(id) ON DELETE CASCADE,
    id text NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    standard text NOT NULL,
    source text NOT NULL,
    excerpt text NOT NULL,
    matches_claim boolean NOT NULL,
    PRIMARY KEY (claim_id, id)
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_evidence_resolutions (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    claim_id text NOT NULL,
    status text NOT NULL,
    reason_code text NOT NULL,
    recorded_at text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_pattern_tags (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    counterparty text NOT NULL,
    rail text NOT NULL,
    pattern_type text NOT NULL,
    observation text NOT NULL,
    average_lag_minutes integer NOT NULL,
    occurrences integer NOT NULL,
    proposed_change text NOT NULL,
    current_value text NOT NULL,
    proposed_value text NOT NULL,
    status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reconciliation_breaks (
    id serial PRIMARY KEY,
    break_id text NOT NULL UNIQUE,
    match_id text,
    transaction_id text NOT NULL,
    entity_id text NOT NULL,
    account_id text,
    amount double precision,
    currency text,
    reason_code text NOT NULL,
    category text,
    status text NOT NULL DEFAULT 'OPEN',
    assigned_to text,
    priority integer NOT NULL DEFAULT 3,
    resolution_notes text,
    resolved_at timestamp,
    due_at timestamp,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS sort_order integer`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS priority_label text`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS bank text`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS ledger_ref text`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS bank_ref text`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS source text`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS counterparty text`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS age_minutes integer`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS cutoff_utc text`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS sla_minutes integer`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS confidence integer`,
  `ALTER TABLE reconciliation_breaks ADD COLUMN IF NOT EXISTS summary text`,
  `CREATE TABLE IF NOT EXISTS reconciliation_matches (
    id serial PRIMARY KEY,
    match_id text NOT NULL UNIQUE,
    transaction_id text NOT NULL,
    matched_reference text,
    status text NOT NULL,
    confidence double precision NOT NULL,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS sort_order integer`,
  `ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS action text`,
  `ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS candidate_ref text`,
  `ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS amount_text text`,
  `ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS detail text`,
  `ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS note text`,
  `ALTER TABLE reconciliation_matches ADD COLUMN IF NOT EXISTS time_utc text`,
  `CREATE TABLE IF NOT EXISTS operator_feedback (
    id serial PRIMARY KEY,
    feedback_id text NOT NULL UNIQUE,
    case_id text NOT NULL,
    actor_id text,
    decision text NOT NULL,
    notes text,
    adjusted_threshold double precision,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS sort_order integer`,
  `ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS model_suggestion text`,
  `ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS analyst_decision text`,
  `ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS outcome text`,
  `ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS analyst_label text`,
  `ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS timestamp_utc text`,
  `ALTER TABLE operator_feedback ADD COLUMN IF NOT EXISTS note_text text`,
  `CREATE TABLE IF NOT EXISTS reconciliation_retraining_candidates (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    model text NOT NULL,
    change text NOT NULL,
    samples integer NOT NULL,
    expected_impact text NOT NULL,
    status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reconciliation_copilot_drafts (
    draft_id text PRIMARY KEY,
    body text NOT NULL,
    sent boolean NOT NULL DEFAULT false,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS reconciliation_state_meta (
    key text PRIMARY KEY,
    value jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_payments (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    rail text NOT NULL,
    beneficiary text NOT NULL,
    corridor text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    value_date text NOT NULL,
    status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS settlement_corridor_sweeps (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    corridor text NOT NULL,
    source_account text NOT NULL,
    target_account text NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS risk_policies (
    policy_id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    name text NOT NULL,
    category text NOT NULL,
    scope text NOT NULL,
    threshold text NOT NULL,
    current_value text NOT NULL,
    limit_breach_pct double precision NOT NULL,
    rule_target text NOT NULL,
    model_feature text NOT NULL,
    status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS risk_counterparty_tiers (
    counterparty text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    tier text NOT NULL,
    sla_minutes integer NOT NULL,
    concentration_pct double precision NOT NULL,
    second_check boolean NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS risk_models (
    model_version text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    model_name text NOT NULL,
    stage text NOT NULL,
    precision double precision NOT NULL,
    recall double precision NOT NULL,
    pr_auc double precision NOT NULL,
    false_positive_rate double precision NOT NULL,
    wape_pct double precision NOT NULL,
    mae double precision NOT NULL,
    interval_coverage_pct integer NOT NULL,
    feature_drift_score double precision NOT NULL,
    override_rate_pct double precision NOT NULL,
    gate_status text NOT NULL,
    notes text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS risk_feature_drift (
    feature text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    drift_score double precision NOT NULL,
    threshold double precision NOT NULL,
    status text NOT NULL,
    detail text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS risk_manual_overrides (
    case_id text NOT NULL,
    override_date text NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    model_version text NOT NULL,
    override_reason_code text NOT NULL,
    approver_id text NOT NULL,
    immutable_log_hash text NOT NULL,
    PRIMARY KEY (case_id, override_date)
  )`,
  `CREATE TABLE IF NOT EXISTS risk_bcbs_snapshots (
    snapshot_id text NOT NULL,
    time_utc text NOT NULL,
    account text NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    ledger_balance text NOT NULL,
    statement_balance text NOT NULL,
    buffer text NOT NULL,
    overdraft text NOT NULL,
    shortfall_minutes integer NOT NULL,
    reconciled boolean NOT NULL DEFAULT false,
    PRIMARY KEY (snapshot_id, time_utc, account)
  )`,
  `CREATE TABLE IF NOT EXISTS risk_shortfall_history (
    shortfall_date text NOT NULL,
    account text NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    peak_shortfall text NOT NULL,
    duration_minutes integer NOT NULL,
    cause text NOT NULL,
    overdraft_cost text NOT NULL,
    PRIMARY KEY (shortfall_date, account)
  )`,
  `CREATE TABLE IF NOT EXISTS risk_report_packs (
    pack_id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    name text NOT NULL,
    audience text NOT NULL,
    period text NOT NULL,
    status text NOT NULL,
    format text NOT NULL,
    exported boolean NOT NULL DEFAULT false
  )`,
  `CREATE TABLE IF NOT EXISTS risk_audit_events (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    time_utc text NOT NULL,
    actor text NOT NULL,
    actor_type text NOT NULL,
    action text NOT NULL,
    resource text NOT NULL,
    policy_id text NOT NULL,
    approver_id text NOT NULL,
    immutable_log_hash text NOT NULL,
    citation_ids jsonb NOT NULL,
    funds_movement boolean NOT NULL,
    llm_initiated boolean NOT NULL,
    rbac_ok boolean NOT NULL,
    sod_ok boolean NOT NULL,
    tokenized boolean NOT NULL,
    verified boolean NOT NULL DEFAULT false
  )`,
  `CREATE TABLE IF NOT EXISTS risk_sod_checks (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    actor text NOT NULL,
    conflicting_roles text NOT NULL,
    detail text NOT NULL,
    status text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS risk_compliance_controls (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    framework text NOT NULL,
    requirement text NOT NULL,
    owner text NOT NULL,
    status text NOT NULL,
    last_check_utc text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS risk_scenarios (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    name text NOT NULL,
    cluster text NOT NULL,
    severity text NOT NULL,
    probability_pct double precision NOT NULL,
    projected_shortfall text NOT NULL,
    buffer_after text NOT NULL,
    overdraft_cost text NOT NULL,
    buffer_reduction_tested_pct double precision NOT NULL,
    buffer_reduction_pass boolean NOT NULL,
    narrative text NOT NULL,
    validated boolean NOT NULL DEFAULT false
  )`,
  `CREATE TABLE IF NOT EXISTS risk_escalations (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    title text NOT NULL,
    routed_from text NOT NULL,
    category text NOT NULL,
    policy_id text NOT NULL,
    limit_breach_pct double precision NOT NULL,
    amount double precision NOT NULL,
    currency text NOT NULL,
    requested_by text NOT NULL,
    detail text NOT NULL,
    status text NOT NULL,
    approver_id text
  )`,
  `CREATE TABLE IF NOT EXISTS risk_root_cause_steps (
    stage text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    title text NOT NULL,
    detail text NOT NULL,
    tone text NOT NULL
  )`,
];

async function ensureDomainTables(): Promise<void> {
  if (!storeGlobal.__cashLiquidityDomainTables) {
    storeGlobal.__cashLiquidityDomainTables = (async () => {
      await getPool().query(DDL.join(";\n"));
    })().catch((error: unknown) => {
      storeGlobal.__cashLiquidityDomainTables = undefined;
      throw error;
    });
  }
  await storeGlobal.__cashLiquidityDomainTables;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** True when both slices serialize to the same JSON. Used to skip unchanged tables. */
function sameSlice(a: unknown, b: unknown): boolean {
  if (a === undefined || b === undefined) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

async function bulkInsert(
  client: PoolClient,
  table: string,
  columns: string[],
  rows: unknown[][],
): Promise<void> {
  const chunkSize = 100;
  for (let start = 0; start < rows.length; start += chunkSize) {
    const chunk = rows.slice(start, start + chunkSize);
    const placeholders = chunk
      .map(
        (_, rowIndex) =>
          `(${columns
            .map((__, columnIndex) => `$${rowIndex * columns.length + columnIndex + 1}`)
            .join(",")})`,
      )
      .join(",");
    await client.query(
      `INSERT INTO ${table} (${columns.join(",")}) VALUES ${placeholders}`,
      chunk.flat(),
    );
  }
}

function priorityToInt(priority: string): number {
  if (priority === "P1") return 1;
  if (priority === "P2") return 2;
  return 3;
}

function intToPriority(value: unknown): string {
  if (Number(value) === 1) return "P1";
  if (Number(value) === 2) return "P2";
  return "P3";
}

function normalizeState(
  workspace: DomainWorkspace,
  legacy: unknown,
  seed: unknown,
): SettlementsStateData | ReconciliationStateData | RiskStateData {
  const incoming =
    legacy && typeof legacy === "object" ? (legacy as Record<string, unknown>) : {};
  if (workspace === "settlements") {
    const seeded = seed as SettlementsStateData;
    return {
      ...seeded,
      ...incoming,
      queue: Array.isArray(incoming.queue) ? (incoming.queue as QueueItem[]) : seeded.queue,
      releases: Array.isArray(incoming.releases)
        ? (incoming.releases as ReleaseItem[])
        : seeded.releases,
      payments: Array.isArray(incoming.payments)
        ? (incoming.payments as PaymentInstruction[])
        : seeded.payments,
      sweeps: Array.isArray(incoming.sweeps)
        ? (incoming.sweeps as CorridorSweep[])
        : seeded.sweeps,
      flaggedQueueIds: Array.isArray(incoming.flaggedQueueIds)
        ? (incoming.flaggedQueueIds as string[])
        : seeded.flaggedQueueIds,
      failures: Array.isArray(incoming.failures)
        ? (incoming.failures as UpstreamFailure[])
        : seeded.failures,
      dispositions: Array.isArray(incoming.dispositions)
        ? (incoming.dispositions as DispositionItem[])
        : seeded.dispositions,
      remediations: Array.isArray(incoming.remediations)
        ? (incoming.remediations as RemediationAction[])
        : seeded.remediations,
      evidenceClaims: Array.isArray(incoming.evidenceClaims)
        ? (incoming.evidenceClaims as EvidenceClaim[])
        : seeded.evidenceClaims,
      evidenceLog: Array.isArray(incoming.evidenceLog)
        ? (incoming.evidenceLog as EvidenceResolution[])
        : seeded.evidenceLog,
      patternTags: Array.isArray(incoming.patternTags)
        ? (incoming.patternTags as PatternTag[])
        : seeded.patternTags,
    };
  }
  if (workspace === "risk") {
    const seeded = seed as RiskStateData;
    return {
      ...seeded,
      ...incoming,
      policies: Array.isArray(incoming.policies)
        ? (incoming.policies as PolicyRule[])
        : seeded.policies,
      counterpartyTiers: Array.isArray(incoming.counterpartyTiers)
        ? (incoming.counterpartyTiers as CounterpartyTier[])
        : seeded.counterpartyTiers,
      models: Array.isArray(incoming.models)
        ? (incoming.models as ModelEvaluation[])
        : seeded.models,
      featureDrift: Array.isArray(incoming.featureDrift)
        ? (incoming.featureDrift as FeatureDriftRow[])
        : seeded.featureDrift,
      manualOverrides: Array.isArray(incoming.manualOverrides)
        ? (incoming.manualOverrides as ManualOverride[])
        : seeded.manualOverrides,
      snapshots: Array.isArray(incoming.snapshots)
        ? (incoming.snapshots as BcbsSnapshot[])
        : seeded.snapshots,
      shortfallHistory: Array.isArray(incoming.shortfallHistory)
        ? (incoming.shortfallHistory as ShortfallRow[])
        : seeded.shortfallHistory,
      reportPacks: Array.isArray(incoming.reportPacks)
        ? (incoming.reportPacks as ReportPack[])
        : seeded.reportPacks,
      exportedPackIds: Array.isArray(incoming.exportedPackIds)
        ? (incoming.exportedPackIds as string[])
        : seeded.exportedPackIds,
      auditEvents: Array.isArray(incoming.auditEvents)
        ? (incoming.auditEvents as AuditReviewEvent[])
        : seeded.auditEvents,
      verifiedEventIds: Array.isArray(incoming.verifiedEventIds)
        ? (incoming.verifiedEventIds as string[])
        : seeded.verifiedEventIds,
      sodChecks: Array.isArray(incoming.sodChecks)
        ? (incoming.sodChecks as SodCheck[])
        : seeded.sodChecks,
      complianceControls: Array.isArray(incoming.complianceControls)
        ? (incoming.complianceControls as ComplianceControl[])
        : seeded.complianceControls,
      scenarios: Array.isArray(incoming.scenarios)
        ? (incoming.scenarios as Scenario[])
        : seeded.scenarios,
      validatedScenarioIds: Array.isArray(incoming.validatedScenarioIds)
        ? (incoming.validatedScenarioIds as string[])
        : seeded.validatedScenarioIds,
      escalations: Array.isArray(incoming.escalations)
        ? (incoming.escalations as EscalationCase[])
        : seeded.escalations,
      rootCauseSteps: Array.isArray(incoming.rootCauseSteps)
        ? (incoming.rootCauseSteps as RootCauseStep[])
        : seeded.rootCauseSteps,
    };
  }
  const seeded = seed as ReconciliationStateData;
  return {
    ...seeded,
    ...incoming,
    breakQueue: Array.isArray(incoming.breakQueue)
      ? (incoming.breakQueue as BreakQueueItem[])
      : seeded.breakQueue,
    resolutions: Array.isArray(incoming.resolutions)
      ? (incoming.resolutions as ResolutionEntry[])
      : seeded.resolutions,
    resolvedBreaks: Array.isArray(incoming.resolvedBreaks)
      ? (incoming.resolvedBreaks as string[])
      : seeded.resolvedBreaks,
    decisions: Array.isArray(incoming.decisions)
      ? (incoming.decisions as AnalystDecision[])
      : seeded.decisions,
    retrainingCandidates: Array.isArray(incoming.retrainingCandidates)
      ? (incoming.retrainingCandidates as RetrainingCandidate[])
      : seeded.retrainingCandidates,
    feedbackCaptured:
      typeof incoming.feedbackCaptured === "number"
        ? incoming.feedbackCaptured
        : seeded.feedbackCaptured,
    sentDraftIds: Array.isArray(incoming.sentDraftIds)
      ? (incoming.sentDraftIds as string[])
      : seeded.sentDraftIds,
    draftEdits:
      incoming.draftEdits &&
      typeof incoming.draftEdits === "object" &&
      !Array.isArray(incoming.draftEdits)
        ? (incoming.draftEdits as Record<string, string>)
        : seeded.draftEdits,
  };
}

async function writeSettlementsState(
  client: PoolClient,
  state: SettlementsStateData,
  previous?: SettlementsStateData,
): Promise<void> {
  const skip = {
    queue:
      !!previous &&
      sameSlice(previous.queue, state.queue) &&
      sameSlice(previous.flaggedQueueIds, state.flaggedQueueIds),
    releases: !!previous && sameSlice(previous.releases, state.releases),
    payments: !!previous && sameSlice(previous.payments, state.payments),
    sweeps: !!previous && sameSlice(previous.sweeps, state.sweeps),
    failures: !!previous && sameSlice(previous.failures, state.failures),
    dispositions: !!previous && sameSlice(previous.dispositions, state.dispositions),
    remediations: !!previous && sameSlice(previous.remediations, state.remediations),
    evidence: !!previous && sameSlice(previous.evidenceClaims, state.evidenceClaims),
    evidenceLog: !!previous && sameSlice(previous.evidenceLog, state.evidenceLog),
    patterns: !!previous && sameSlice(previous.patternTags, state.patternTags),
  };

  if (!skip.queue) {
    const flagged = new Set(state.flaggedQueueIds);
    await client.query("TRUNCATE TABLE settlement_queue_items");
    await bulkInsert(
      client,
      "settlement_queue_items",
      ["id", "sort_order", "rail_type", "rail", "counterparty", "amount", "currency", "instruction_type", "cutoff_utc", "sla_minutes", "status", "flagged"],
      state.queue.map((item, index) => [item.id, index, item.railType, item.rail, item.counterparty, item.amount, item.currency, item.instructionType, item.cutoffUtc, item.slaMinutes, item.status, flagged.has(item.id)]),
    );
  }
  if (!skip.releases) {
    await client.query("TRUNCATE TABLE settlement_releases");
    await bulkInsert(
      client,
      "settlement_releases",
      ["id", "sort_order", "rail", "counterparty", "amount", "currency", "cutoff_utc", "status"],
      state.releases.map((item, index) => [item.id, index, item.rail, item.counterparty, item.amount, item.currency, item.cutoffUtc, item.status]),
    );
  }
  if (!skip.payments) {
    await client.query("TRUNCATE TABLE settlement_payments");
    await bulkInsert(
      client,
      "settlement_payments",
      ["id", "sort_order", "rail", "beneficiary", "corridor", "amount", "currency", "value_date", "status"],
      state.payments.map((item, index) => [item.id, index, item.rail, item.beneficiary, item.corridor, item.amount, item.currency, item.valueDate, item.status]),
    );
  }
  if (!skip.sweeps) {
    await client.query("TRUNCATE TABLE settlement_corridor_sweeps");
    await bulkInsert(
      client,
      "settlement_corridor_sweeps",
      ["id", "sort_order", "corridor", "source_account", "target_account", "amount", "currency", "status"],
      state.sweeps.map((item, index) => [item.id, index, item.corridor, item.sourceAccount, item.targetAccount, item.amount, item.currency, item.status]),
    );
  }
  if (!skip.failures) {
    await client.query("TRUNCATE TABLE settlement_upstream_failures");
    await bulkInsert(
      client,
      "settlement_upstream_failures",
      ["id", "sort_order", "category", "source", "reference", "account", "account_type", "amount", "currency", "reported_utc", "delay_minutes", "downstream_break", "detail", "next_step", "status"],
      state.failures.map((item, index) => [item.id, index, item.category, item.source, item.reference, item.account, item.accountType, item.amount, item.currency, item.reportedUtc, item.delayMinutes, item.downstreamBreak, item.detail, item.nextStep, item.status]),
    );
  }
  if (!skip.dispositions) {
    await client.query("TRUNCATE TABLE settlement_dispositions");
    await bulkInsert(
      client,
      "settlement_dispositions",
      ["id", "sort_order", "anomaly_type", "reference", "counterparty", "amount", "currency", "model_score", "model_reason", "suggested_disposition", "suggested_team", "status", "assigned_team"],
      state.dispositions.map((item, index) => [item.id, index, item.anomalyType, item.reference, item.counterparty, item.amount, item.currency, item.modelScore, item.modelReason, item.suggestedDisposition, item.suggestedTeam, item.status, item.assignedTeam]),
    );
  }
  if (!skip.remediations) {
    await client.query("TRUNCATE TABLE settlement_remediations");
    await bulkInsert(
      client,
      "settlement_remediations",
      ["id", "sort_order", "action_type", "reference", "counterparty", "amount", "currency", "description", "required_role", "status", "first_signer", "first_signer_id", "second_signer", "second_signer_id"],
      state.remediations.map((item, index) => [item.id, index, item.actionType, item.reference, item.counterparty, item.amount, item.currency, item.description, item.requiredRole, item.status, item.firstSigner, item.firstSignerId ?? null, item.secondSigner, item.secondSignerId ?? null]),
    );
  }
  if (!skip.evidence) {
    await client.query(
      "TRUNCATE TABLE settlement_evidence_references, settlement_evidence_claims",
    );
    await bulkInsert(
      client,
      "settlement_evidence_claims",
      ["id", "sort_order", "briefing_id", "briefing_title", "case_reference", "claim", "conclusion", "status", "reason_code"],
      state.evidenceClaims.map((claim, index) => [claim.id, index, claim.briefingId, claim.briefingTitle, claim.caseReference, claim.claim, claim.conclusion, claim.status, claim.reasonCode]),
    );
    await bulkInsert(
      client,
      "settlement_evidence_references",
      ["claim_id", "id", "sort_order", "standard", "source", "excerpt", "matches_claim"],
      state.evidenceClaims.flatMap((claim) => claim.references.map((ref, refIndex) => [claim.id, ref.id, refIndex, ref.standard, ref.source, ref.excerpt, ref.matchesClaim])),
    );
  }
  if (!skip.evidenceLog) {
    await client.query("TRUNCATE TABLE settlement_evidence_resolutions");
    await bulkInsert(
      client,
      "settlement_evidence_resolutions",
      ["id", "sort_order", "claim_id", "status", "reason_code", "recorded_at"],
      state.evidenceLog.map((item, index) => [item.id, index, item.claimId, item.status, item.reasonCode, item.recordedAt]),
    );
  }
  if (!skip.patterns) {
    await client.query("TRUNCATE TABLE settlement_pattern_tags");
    await bulkInsert(
      client,
      "settlement_pattern_tags",
      ["id", "sort_order", "counterparty", "rail", "pattern_type", "observation", "average_lag_minutes", "occurrences", "proposed_change", "current_value", "proposed_value", "status"],
      state.patternTags.map((item, index) => [item.id, index, item.counterparty, item.rail, item.patternType, item.observation, item.averageLagMinutes, item.occurrences, item.proposedChange, item.currentValue, item.proposedValue, item.status]),
    );
  }
}

async function readSettlementsState(client: PoolClient): Promise<SettlementsStateData> {
  const dataResult = await client.query(`
    SELECT
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_queue_items t), '[]'::json) AS queue,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_releases t), '[]'::json) AS releases,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_payments t), '[]'::json) AS payments,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_corridor_sweeps t), '[]'::json) AS sweeps,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_upstream_failures t), '[]'::json) AS failures,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_dispositions t), '[]'::json) AS dispositions,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_remediations t), '[]'::json) AS remediations,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_evidence_claims t), '[]'::json) AS claims,
      COALESCE((SELECT json_agg(t ORDER BY claim_id, sort_order, id) FROM settlement_evidence_references t), '[]'::json) AS refs,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_evidence_resolutions t), '[]'::json) AS log,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM settlement_pattern_tags t), '[]'::json) AS patterns
  `);
  const data = dataResult.rows[0] as Record<string, Array<Record<string, unknown>>>;
  const queueRows = data.queue ?? [];
  const releaseRows = data.releases ?? [];
  const paymentRows = data.payments ?? [];
  const sweepRows = data.sweeps ?? [];
  const failureRows = data.failures ?? [];
  const dispositionRows = data.dispositions ?? [];
  const remediationRows = data.remediations ?? [];
  const claimRows = data.claims ?? [];
  const referenceRows = data.refs ?? [];
  const evidenceLogRows = data.log ?? [];
  const patternRows = data.patterns ?? [];

  const referencesByClaim = new Map<string, EvidenceReference[]>();
  for (const row of referenceRows) {
    const claimId = String(row.claim_id);
    const list = referencesByClaim.get(claimId) ?? [];
    list.push({
      id: String(row.id),
      standard: String(row.standard),
      source: String(row.source),
      excerpt: String(row.excerpt),
      matchesClaim: Boolean(row.matches_claim),
    });
    referencesByClaim.set(claimId, list);
  }

  const queue: QueueItem[] = queueRows.map((row) => ({
    id: String(row.id),
    railType: String(row.rail_type),
    rail: String(row.rail),
    counterparty: String(row.counterparty),
    amount: Number(row.amount),
    currency: String(row.currency),
    instructionType: String(row.instruction_type),
    cutoffUtc: String(row.cutoff_utc),
    slaMinutes: Number(row.sla_minutes),
    status: String(row.status),
  }));

  return {
    queue,
    releases: releaseRows.map((row) => ({
      id: String(row.id),
      rail: String(row.rail),
      counterparty: String(row.counterparty),
      amount: Number(row.amount),
      currency: String(row.currency),
      cutoffUtc: String(row.cutoff_utc),
      status: String(row.status),
    })),
    payments: paymentRows.map((row) => ({
      id: String(row.id),
      rail: String(row.rail),
      beneficiary: String(row.beneficiary),
      corridor: String(row.corridor),
      amount: Number(row.amount),
      currency: String(row.currency),
      valueDate: String(row.value_date),
      status: String(row.status),
    })),
    sweeps: sweepRows.map((row) => ({
      id: String(row.id),
      corridor: String(row.corridor),
      sourceAccount: String(row.source_account),
      targetAccount: String(row.target_account),
      amount: Number(row.amount),
      currency: String(row.currency),
      status: String(row.status),
    })),
    flaggedQueueIds: queueRows
      .filter((row) => Boolean(row.flagged))
      .map((row) => String(row.id)),
    failures: failureRows.map((row) => ({
      id: String(row.id),
      category: String(row.category),
      source: String(row.source),
      reference: String(row.reference),
      account: String(row.account),
      accountType: String(row.account_type),
      amount: Number(row.amount),
      currency: String(row.currency),
      reportedUtc: String(row.reported_utc),
      delayMinutes: Number(row.delay_minutes),
      downstreamBreak: String(row.downstream_break),
      detail: String(row.detail),
      nextStep: String(row.next_step),
      status: String(row.status),
    })),
    dispositions: dispositionRows.map((row) => ({
      id: String(row.id),
      anomalyType: String(row.anomaly_type),
      reference: String(row.reference),
      counterparty: String(row.counterparty),
      amount: Number(row.amount),
      currency: String(row.currency),
      modelScore: Number(row.model_score),
      modelReason: String(row.model_reason),
      suggestedDisposition: String(row.suggested_disposition),
      suggestedTeam: String(row.suggested_team),
      status: String(row.status),
      assignedTeam: String(row.assigned_team),
    })),
    remediations: remediationRows.map((row) => ({
      id: String(row.id),
      actionType: String(row.action_type),
      reference: String(row.reference),
      counterparty: String(row.counterparty),
      amount: Number(row.amount),
      currency: String(row.currency),
      description: String(row.description),
      requiredRole: String(row.required_role),
      status: String(row.status),
      firstSigner: row.first_signer == null ? null : String(row.first_signer),
      firstSignerId: row.first_signer_id == null ? null : String(row.first_signer_id),
      secondSigner: row.second_signer == null ? null : String(row.second_signer),
      secondSignerId: row.second_signer_id == null ? null : String(row.second_signer_id),
    })),
    evidenceClaims: claimRows.map((row) => ({
      id: String(row.id),
      briefingId: String(row.briefing_id),
      briefingTitle: String(row.briefing_title),
      caseReference: String(row.case_reference),
      claim: String(row.claim),
      conclusion: String(row.conclusion),
      references: referencesByClaim.get(String(row.id)) ?? [],
      status: String(row.status),
      reasonCode: row.reason_code == null ? null : String(row.reason_code),
    })),
    evidenceLog: evidenceLogRows.map((row) => ({
      id: String(row.id),
      claimId: String(row.claim_id),
      status: String(row.status),
      reasonCode: String(row.reason_code),
      recordedAt: String(row.recorded_at),
    })),
    patternTags: patternRows.map((row) => ({
      id: String(row.id),
      counterparty: String(row.counterparty),
      rail: String(row.rail),
      patternType: String(row.pattern_type),
      observation: String(row.observation),
      averageLagMinutes: Number(row.average_lag_minutes),
      occurrences: Number(row.occurrences),
      proposedChange: String(row.proposed_change),
      currentValue: String(row.current_value),
      proposedValue: String(row.proposed_value),
      status: String(row.status),
    })),
  };
}

async function writeReconciliationState(
  client: PoolClient,
  state: ReconciliationStateData,
  previous?: ReconciliationStateData,
): Promise<void> {
  const skipBreaks = !!previous && sameSlice(previous.breakQueue, state.breakQueue);
  const skipResolutions = !!previous && sameSlice(previous.resolutions, state.resolutions);
  const skipDecisions = !!previous && sameSlice(previous.decisions, state.decisions);
  const skipCandidates = !!previous && sameSlice(previous.retrainingCandidates, state.retrainingCandidates);
  const skipDrafts =
    !!previous &&
    sameSlice(previous.draftEdits, state.draftEdits) &&
    sameSlice(previous.sentDraftIds, state.sentDraftIds);
  const skipMeta =
    !!previous &&
    sameSlice(previous.feedbackCaptured, state.feedbackCaptured) &&
    sameSlice(previous.resolvedBreaks, state.resolvedBreaks) &&
    sameSlice(previous.sentDraftIds, state.sentDraftIds);

  if (!skipBreaks) {
  await client.query("DELETE FROM reconciliation_breaks WHERE break_id LIKE 'BRK-%'");

  for (const [index, item] of state.breakQueue.entries()) {
    await client.query(
      `INSERT INTO reconciliation_breaks
        (break_id, match_id, transaction_id, entity_id, account_id, amount, currency,
         reason_code, category, status, assigned_to, priority, resolution_notes, resolved_at,
         due_at, sort_order, priority_label, bank, ledger_ref, bank_ref, source, counterparty,
         age_minutes, cutoff_utc, sla_minutes, confidence, summary)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)`,
      [
        item.id,
        null,
        item.ledgerRef || item.id,
        item.account,
        item.account,
        item.amount,
        item.currency,
        item.category,
        item.category,
        item.status,
        null,
        priorityToInt(item.priority),
        null,
        item.status === "resolved" ? new Date() : null,
        null,
        index,
        item.priority,
        item.bank,
        item.ledgerRef,
        item.bankRef,
        item.source,
        item.counterparty,
        item.ageMinutes,
        item.cutoffUtc,
        item.slaMinutes,
        item.confidence,
        item.summary,
      ],
    );
  }
  }

  if (!skipResolutions) {
  await client.query("DELETE FROM reconciliation_matches WHERE match_id LIKE 'RES-%'");
  for (const [index, item] of state.resolutions.entries()) {
    await client.query(
      `INSERT INTO reconciliation_matches
        (match_id, transaction_id, matched_reference, status, confidence, sort_order,
         action, candidate_ref, amount_text, detail, note, time_utc)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        item.id,
        item.breakId,
        null,
        item.action,
        0,
        index,
        item.action,
        null,
        null,
        item.detail,
        item.note,
        item.timeUtc,
      ],
    );
  }
  }

  if (!skipDecisions) {
  await client.query("DELETE FROM operator_feedback WHERE feedback_id LIKE 'DEC-%'");
  for (const [index, item] of state.decisions.entries()) {
    await client.query(
      `INSERT INTO operator_feedback
        (feedback_id, case_id, actor_id, decision, notes, adjusted_threshold, sort_order,
         model_suggestion, analyst_decision, outcome, analyst_label, timestamp_utc, note_text)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        item.id,
        item.breakId,
        null,
        item.outcome,
        item.note,
        null,
        index,
        item.modelSuggestion,
        item.analystDecision,
        item.outcome,
        item.analyst,
        item.timestampUtc,
        item.note,
      ],
    );
  }
  }

  if (!skipCandidates) {
  await client.query("DELETE FROM reconciliation_retraining_candidates");
  for (const [index, item] of state.retrainingCandidates.entries()) {
    await client.query(
      `INSERT INTO reconciliation_retraining_candidates
        (id, sort_order, model, change, samples, expected_impact, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [item.id, index, item.model, item.change, item.samples, item.expectedImpact, item.status],
    );
  }
  }

  if (!skipDrafts) {
  await client.query("DELETE FROM reconciliation_copilot_drafts");
  const draftIds = new Set([
    ...Object.keys(state.draftEdits),
    ...state.sentDraftIds,
  ]);
  for (const draftId of draftIds) {
    await client.query(
      `INSERT INTO reconciliation_copilot_drafts (draft_id, body, sent)
       VALUES ($1,$2,$3)`,
      [draftId, state.draftEdits[draftId] ?? "", state.sentDraftIds.includes(draftId)],
    );
  }
  }

  if (!skipMeta) {
  await client.query("DELETE FROM reconciliation_state_meta");
  await client.query(
    `INSERT INTO reconciliation_state_meta (key, value) VALUES ($1, $2::jsonb), ($3, $4::jsonb), ($5, $6::jsonb)`,
    [
      "feedbackCaptured",
      JSON.stringify(state.feedbackCaptured),
      "resolvedBreaks",
      JSON.stringify(state.resolvedBreaks),
      "sentDraftIds",
      JSON.stringify(state.sentDraftIds),
    ],
  );
  }
}

async function readReconciliationState(
  client: PoolClient,
  seed: ReconciliationStateData,
): Promise<ReconciliationStateData> {
  const breakRows = (
    await client.query(
      "SELECT * FROM reconciliation_breaks WHERE break_id LIKE 'BRK-%' ORDER BY sort_order NULLS LAST, break_id",
    )
  ).rows;
  const resolutionRows = (
    await client.query(
      "SELECT * FROM reconciliation_matches WHERE match_id LIKE 'RES-%' ORDER BY sort_order NULLS LAST, match_id",
    )
  ).rows;
  const decisionRows = (
    await client.query(
      "SELECT * FROM operator_feedback WHERE feedback_id LIKE 'DEC-%' ORDER BY sort_order NULLS LAST, feedback_id",
    )
  ).rows;
  const candidateRows = (
    await client.query(
      "SELECT * FROM reconciliation_retraining_candidates ORDER BY sort_order, id",
    )
  ).rows;
  const draftRows = (
    await client.query("SELECT * FROM reconciliation_copilot_drafts ORDER BY draft_id")
  ).rows;
  const metaRows = (
    await client.query("SELECT key, value FROM reconciliation_state_meta")
  ).rows;

  const meta = new Map<string, unknown>();
  for (const row of metaRows) {
    meta.set(String(row.key), row.value);
  }

  const draftEdits: Record<string, string> = {};
  for (const row of draftRows) {
    draftEdits[String(row.draft_id)] = String(row.body);
  }

  const sentFromMeta = meta.get("sentDraftIds");
  const sentDraftIds = Array.isArray(sentFromMeta)
    ? (sentFromMeta as string[])
    : draftRows.filter((row) => Boolean(row.sent)).map((row) => String(row.draft_id));
  const resolvedFromMeta = meta.get("resolvedBreaks");
  const resolvedBreaks = Array.isArray(resolvedFromMeta)
    ? (resolvedFromMeta as string[])
    : seed.resolvedBreaks;
  const capturedFromMeta = meta.get("feedbackCaptured");

  return {
    breakQueue: breakRows.map((row) => ({
      id: String(row.break_id),
      priority: row.priority_label
        ? String(row.priority_label)
        : intToPriority(row.priority),
      category: String(row.category ?? row.reason_code),
      account: String(row.entity_id),
      bank: String(row.bank ?? ""),
      currency: String(row.currency ?? ""),
      amount: Number(row.amount ?? 0),
      ledgerRef: String(row.ledger_ref ?? ""),
      bankRef: String(row.bank_ref ?? ""),
      source: String(row.source ?? ""),
      counterparty: String(row.counterparty ?? ""),
      ageMinutes: Number(row.age_minutes ?? 0),
      cutoffUtc: String(row.cutoff_utc ?? ""),
      slaMinutes: Number(row.sla_minutes ?? 0),
      confidence: Number(row.confidence ?? 0),
      summary: String(row.summary ?? ""),
      status: String(row.status),
    })),
    resolutions: resolutionRows.map((row) => ({
      id: String(row.match_id),
      breakId: String(row.transaction_id),
      action: String(row.action ?? row.status),
      detail: String(row.detail ?? ""),
      note: String(row.note ?? ""),
      timeUtc: String(row.time_utc ?? ""),
    })),
    resolvedBreaks,
    decisions: decisionRows.map((row) => ({
      id: String(row.feedback_id),
      breakId: String(row.case_id),
      modelSuggestion: String(row.model_suggestion ?? ""),
      analystDecision: String(row.analyst_decision ?? ""),
      outcome: String(row.outcome ?? row.decision),
      analyst: String(row.analyst_label ?? ""),
      timestampUtc: String(row.timestamp_utc ?? ""),
      note: String(row.note_text ?? row.notes ?? ""),
    })),
    retrainingCandidates: candidateRows.map((row) => ({
      id: String(row.id),
      model: String(row.model),
      change: String(row.change),
      samples: Number(row.samples),
      expectedImpact: String(row.expected_impact),
      status: String(row.status),
    })),
    feedbackCaptured:
      typeof capturedFromMeta === "number" ? capturedFromMeta : seed.feedbackCaptured,
    sentDraftIds,
    draftEdits,
  };
}

async function writeRiskState(
  client: PoolClient,
  state: RiskStateData,
  previous?: RiskStateData,
): Promise<void> {
  const skip = {
    policies: !!previous && sameSlice(previous.policies, state.policies),
    tiers: !!previous && sameSlice(previous.counterpartyTiers, state.counterpartyTiers),
    models: !!previous && sameSlice(previous.models, state.models),
    drift: !!previous && sameSlice(previous.featureDrift, state.featureDrift),
    overrides: !!previous && sameSlice(previous.manualOverrides, state.manualOverrides),
    snapshots: !!previous && sameSlice(previous.snapshots, state.snapshots),
    shortfalls: !!previous && sameSlice(previous.shortfallHistory, state.shortfallHistory),
    packs:
      !!previous &&
      sameSlice(previous.reportPacks, state.reportPacks) &&
      sameSlice(previous.exportedPackIds, state.exportedPackIds),
    audit:
      !!previous &&
      sameSlice(previous.auditEvents, state.auditEvents) &&
      sameSlice(previous.verifiedEventIds, state.verifiedEventIds),
    sod: !!previous && sameSlice(previous.sodChecks, state.sodChecks),
    controls: !!previous && sameSlice(previous.complianceControls, state.complianceControls),
    scenarios:
      !!previous &&
      sameSlice(previous.scenarios, state.scenarios) &&
      sameSlice(previous.validatedScenarioIds, state.validatedScenarioIds),
    escalations: !!previous && sameSlice(previous.escalations, state.escalations),
    chain: !!previous && sameSlice(previous.rootCauseSteps, state.rootCauseSteps),
  };

  if (!skip.policies) {
    await client.query("TRUNCATE TABLE risk_policies");
    await bulkInsert(
      client,
      "risk_policies",
      ["policy_id", "sort_order", "name", "category", "scope", "threshold", "current_value", "limit_breach_pct", "rule_target", "model_feature", "status"],
      state.policies.map((item, index) => [item.policyId, index, item.name, item.category, item.scope, item.threshold, item.current, item.limitBreachPct, item.ruleTarget, item.modelFeature, item.status]),
    );
  }
  if (!skip.tiers) {
    await client.query("TRUNCATE TABLE risk_counterparty_tiers");
    await bulkInsert(
      client,
      "risk_counterparty_tiers",
      ["counterparty", "sort_order", "tier", "sla_minutes", "concentration_pct", "second_check"],
      state.counterpartyTiers.map((item, index) => [item.counterparty, index, item.tier, item.slaMinutes, item.concentrationPct, item.secondCheck]),
    );
  }
  if (!skip.models) {
    await client.query("TRUNCATE TABLE risk_models");
    await bulkInsert(
      client,
      "risk_models",
      ["model_version", "sort_order", "model_name", "stage", "precision", "recall", "pr_auc", "false_positive_rate", "wape_pct", "mae", "interval_coverage_pct", "feature_drift_score", "override_rate_pct", "gate_status", "notes"],
      state.models.map((item, index) => [item.modelVersion, index, item.modelName, item.stage, item.precision, item.recall, item.prAuc, item.falsePositiveRate, item.wapePct, item.mae, item.intervalCoveragePct, item.featureDriftScore, item.overrideRatePct, item.gateStatus, item.notes]),
    );
  }
  if (!skip.drift) {
    await client.query("TRUNCATE TABLE risk_feature_drift");
    await bulkInsert(
      client,
      "risk_feature_drift",
      ["feature", "sort_order", "drift_score", "threshold", "status", "detail"],
      state.featureDrift.map((item, index) => [item.feature, index, item.driftScore, item.threshold, item.status, item.detail]),
    );
  }
  if (!skip.overrides) {
    await client.query("TRUNCATE TABLE risk_manual_overrides");
    await bulkInsert(
      client,
      "risk_manual_overrides",
      ["case_id", "override_date", "sort_order", "model_version", "override_reason_code", "approver_id", "immutable_log_hash"],
      state.manualOverrides.map((item, index) => [item.caseId, item.date, index, item.modelVersion, item.overrideReasonCode, item.approverId, item.immutableLogHash]),
    );
  }
  if (!skip.snapshots) {
    await client.query("TRUNCATE TABLE risk_bcbs_snapshots");
    await bulkInsert(
      client,
      "risk_bcbs_snapshots",
      ["snapshot_id", "time_utc", "account", "sort_order", "ledger_balance", "statement_balance", "buffer", "overdraft", "shortfall_minutes", "reconciled"],
      state.snapshots.map((item, index) => [item.snapshotId, item.timeUtc, item.account, index, item.ledgerBalance, item.statementBalance, item.buffer, item.overdraft, item.shortfallMinutes, item.reconciled]),
    );
  }
  if (!skip.shortfalls) {
    await client.query("TRUNCATE TABLE risk_shortfall_history");
    await bulkInsert(
      client,
      "risk_shortfall_history",
      ["shortfall_date", "account", "sort_order", "peak_shortfall", "duration_minutes", "cause", "overdraft_cost"],
      state.shortfallHistory.map((item, index) => [item.date, item.account, index, item.peakShortfall, item.durationMinutes, item.cause, item.overdraftCost]),
    );
  }
  if (!skip.packs) {
    const exportedPacks = new Set(state.exportedPackIds);
    await client.query("TRUNCATE TABLE risk_report_packs");
    await bulkInsert(
      client,
      "risk_report_packs",
      ["pack_id", "sort_order", "name", "audience", "period", "status", "format", "exported"],
      state.reportPacks.map((item, index) => [item.packId, index, item.name, item.audience, item.period, item.status, item.format, exportedPacks.has(item.packId)]),
    );
  }
  if (!skip.audit) {
    const verifiedEvents = new Set(state.verifiedEventIds);
    await client.query("TRUNCATE TABLE risk_audit_events");
    await bulkInsert(
      client,
      "risk_audit_events",
      ["id", "sort_order", "time_utc", "actor", "actor_type", "action", "resource", "policy_id", "approver_id", "immutable_log_hash", "citation_ids", "funds_movement", "llm_initiated", "rbac_ok", "sod_ok", "tokenized", "verified"],
      state.auditEvents.map((item, index) => [item.id, index, item.timeUtc, item.actor, item.actorType, item.action, item.resource, item.policyId, item.approverId, item.immutableLogHash, JSON.stringify(item.citationIds), item.fundsMovement, item.llmInitiated, item.rbacOk, item.sodOk, item.tokenized, verifiedEvents.has(item.id)]),
    );
  }
  if (!skip.sod) {
    await client.query("TRUNCATE TABLE risk_sod_checks");
    await bulkInsert(
      client,
      "risk_sod_checks",
      ["id", "sort_order", "actor", "conflicting_roles", "detail", "status"],
      state.sodChecks.map((item, index) => [item.id, index, item.actor, item.conflictingRoles, item.detail, item.status]),
    );
  }
  if (!skip.controls) {
    await client.query("TRUNCATE TABLE risk_compliance_controls");
    await bulkInsert(
      client,
      "risk_compliance_controls",
      ["id", "sort_order", "framework", "requirement", "owner", "status", "last_check_utc"],
      state.complianceControls.map((item, index) => [item.id, index, item.framework, item.requirement, item.owner, item.status, item.lastCheckUtc]),
    );
  }
  if (!skip.scenarios) {
    const validatedScenarios = new Set(state.validatedScenarioIds);
    await client.query("TRUNCATE TABLE risk_scenarios");
    await bulkInsert(
      client,
      "risk_scenarios",
      ["id", "sort_order", "name", "cluster", "severity", "probability_pct", "projected_shortfall", "buffer_after", "overdraft_cost", "buffer_reduction_tested_pct", "buffer_reduction_pass", "narrative", "validated"],
      state.scenarios.map((item, index) => [item.id, index, item.name, item.cluster, item.severity, item.probabilityPct, item.projectedShortfall, item.bufferAfter, item.overdraftCost, item.bufferReductionTestedPct, item.bufferReductionPass, item.narrative, validatedScenarios.has(item.id)]),
    );
  }
  if (!skip.escalations) {
    await client.query("TRUNCATE TABLE risk_escalations");
    await bulkInsert(
      client,
      "risk_escalations",
      ["id", "sort_order", "title", "routed_from", "category", "policy_id", "limit_breach_pct", "amount", "currency", "requested_by", "detail", "status", "approver_id"],
      state.escalations.map((item, index) => [item.id, index, item.title, item.routedFrom, item.category, item.policyId, item.limitBreachPct, item.amount, item.currency, item.requestedBy, item.detail, item.status, item.approverId]),
    );
  }
  if (!skip.chain) {
    await client.query("TRUNCATE TABLE risk_root_cause_steps");
    await bulkInsert(
      client,
      "risk_root_cause_steps",
      ["stage", "sort_order", "title", "detail", "tone"],
      state.rootCauseSteps.map((item, index) => [item.stage, index, item.title, item.detail, item.tone]),
    );
  }
}

async function readRiskState(client: PoolClient): Promise<RiskStateData> {
  const dataResult = await client.query(`
    SELECT
      COALESCE((SELECT json_agg(t ORDER BY sort_order, policy_id) FROM risk_policies t), '[]'::json) AS policies,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, counterparty) FROM risk_counterparty_tiers t), '[]'::json) AS tiers,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, model_version) FROM risk_models t), '[]'::json) AS models,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, feature) FROM risk_feature_drift t), '[]'::json) AS drift,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, case_id) FROM risk_manual_overrides t), '[]'::json) AS overrides,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, snapshot_id, account) FROM risk_bcbs_snapshots t), '[]'::json) AS snapshots,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, shortfall_date) FROM risk_shortfall_history t), '[]'::json) AS shortfalls,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, pack_id) FROM risk_report_packs t), '[]'::json) AS packs,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_audit_events t), '[]'::json) AS audit,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_sod_checks t), '[]'::json) AS sod,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_compliance_controls t), '[]'::json) AS controls,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_scenarios t), '[]'::json) AS scenarios,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, id) FROM risk_escalations t), '[]'::json) AS escalations,
      COALESCE((SELECT json_agg(t ORDER BY sort_order, stage) FROM risk_root_cause_steps t), '[]'::json) AS chain
  `);
  const data = dataResult.rows[0] as Record<string, Array<Record<string, unknown>>>;
  const policyRows = data.policies ?? [];
  const tierRows = data.tiers ?? [];
  const modelRows = data.models ?? [];
  const driftRows = data.drift ?? [];
  const overrideRows = data.overrides ?? [];
  const snapshotRows = data.snapshots ?? [];
  const shortfallRows = data.shortfalls ?? [];
  const packRows = data.packs ?? [];
  const auditRows = data.audit ?? [];
  const sodRows = data.sod ?? [];
  const controlRows = data.controls ?? [];
  const scenarioRows = data.scenarios ?? [];
  const escalationRows = data.escalations ?? [];
  const chainRows = data.chain ?? [];

  return {
    policies: policyRows.map((row) => ({
      policyId: String(row.policy_id),
      name: String(row.name),
      category: String(row.category),
      scope: String(row.scope),
      threshold: String(row.threshold),
      current: String(row.current_value),
      limitBreachPct: Number(row.limit_breach_pct),
      ruleTarget: String(row.rule_target),
      modelFeature: String(row.model_feature),
      status: String(row.status),
    })),
    counterpartyTiers: tierRows.map((row) => ({
      counterparty: String(row.counterparty),
      tier: String(row.tier),
      slaMinutes: Number(row.sla_minutes),
      concentrationPct: Number(row.concentration_pct),
      secondCheck: Boolean(row.second_check),
    })),
    models: modelRows.map((row) => ({
      modelVersion: String(row.model_version),
      modelName: String(row.model_name),
      stage: String(row.stage),
      precision: Number(row.precision),
      recall: Number(row.recall),
      prAuc: Number(row.pr_auc),
      falsePositiveRate: Number(row.false_positive_rate),
      wapePct: Number(row.wape_pct),
      mae: Number(row.mae),
      intervalCoveragePct: Number(row.interval_coverage_pct),
      featureDriftScore: Number(row.feature_drift_score),
      overrideRatePct: Number(row.override_rate_pct),
      gateStatus: String(row.gate_status),
      notes: String(row.notes),
    })),
    featureDrift: driftRows.map((row) => ({
      feature: String(row.feature),
      driftScore: Number(row.drift_score),
      threshold: Number(row.threshold),
      status: String(row.status),
      detail: String(row.detail),
    })),
    manualOverrides: overrideRows.map((row) => ({
      caseId: String(row.case_id),
      modelVersion: String(row.model_version),
      overrideReasonCode: String(row.override_reason_code),
      approverId: String(row.approver_id),
      immutableLogHash: String(row.immutable_log_hash),
      date: String(row.override_date),
    })),
    snapshots: snapshotRows.map((row) => ({
      snapshotId: String(row.snapshot_id),
      timeUtc: String(row.time_utc),
      account: String(row.account),
      ledgerBalance: String(row.ledger_balance),
      statementBalance: String(row.statement_balance),
      buffer: String(row.buffer),
      overdraft: String(row.overdraft),
      shortfallMinutes: Number(row.shortfall_minutes),
      reconciled: Boolean(row.reconciled),
    })),
    shortfallHistory: shortfallRows.map((row) => ({
      date: String(row.shortfall_date),
      account: String(row.account),
      peakShortfall: String(row.peak_shortfall),
      durationMinutes: Number(row.duration_minutes),
      cause: String(row.cause),
      overdraftCost: String(row.overdraft_cost),
    })),
    reportPacks: packRows.map((row) => ({
      packId: String(row.pack_id),
      name: String(row.name),
      audience: String(row.audience),
      period: String(row.period),
      status: String(row.status),
      format: String(row.format),
    })),
    exportedPackIds: packRows.filter((row) => Boolean(row.exported)).map((row) => String(row.pack_id)),
    auditEvents: auditRows.map((row) => ({
      id: String(row.id),
      timeUtc: String(row.time_utc),
      actor: String(row.actor),
      actorType: String(row.actor_type),
      action: String(row.action),
      resource: String(row.resource),
      policyId: String(row.policy_id),
      approverId: String(row.approver_id),
      immutableLogHash: String(row.immutable_log_hash),
      citationIds: Array.isArray(row.citation_ids) ? (row.citation_ids as string[]) : [],
      fundsMovement: Boolean(row.funds_movement),
      llmInitiated: Boolean(row.llm_initiated),
      rbacOk: Boolean(row.rbac_ok),
      sodOk: Boolean(row.sod_ok),
      tokenized: Boolean(row.tokenized),
    })),
    verifiedEventIds: auditRows.filter((row) => Boolean(row.verified)).map((row) => String(row.id)),
    sodChecks: sodRows.map((row) => ({
      id: String(row.id),
      actor: String(row.actor),
      conflictingRoles: String(row.conflicting_roles),
      detail: String(row.detail),
      status: String(row.status),
    })),
    complianceControls: controlRows.map((row) => ({
      id: String(row.id),
      framework: String(row.framework),
      requirement: String(row.requirement),
      owner: String(row.owner),
      status: String(row.status),
      lastCheckUtc: String(row.last_check_utc),
    })),
    scenarios: scenarioRows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      cluster: String(row.cluster),
      severity: String(row.severity),
      probabilityPct: Number(row.probability_pct),
      projectedShortfall: String(row.projected_shortfall),
      bufferAfter: String(row.buffer_after),
      overdraftCost: String(row.overdraft_cost),
      bufferReductionTestedPct: Number(row.buffer_reduction_tested_pct),
      bufferReductionPass: Boolean(row.buffer_reduction_pass),
      narrative: String(row.narrative),
    })),
    validatedScenarioIds: scenarioRows.filter((row) => Boolean(row.validated)).map((row) => String(row.id)),
    escalations: escalationRows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      routedFrom: String(row.routed_from),
      category: String(row.category),
      policyId: String(row.policy_id),
      limitBreachPct: Number(row.limit_breach_pct),
      amount: Number(row.amount),
      currency: String(row.currency),
      requestedBy: String(row.requested_by),
      detail: String(row.detail),
      status: String(row.status),
      approverId: row.approver_id == null ? null : String(row.approver_id),
    })),
    rootCauseSteps: chainRows.map((row) => ({
      stage: String(row.stage),
      title: String(row.title),
      detail: String(row.detail),
      tone: String(row.tone),
    })),
  };
}

async function writeDomainState(
  client: PoolClient,
  workspace: DomainWorkspace,
  state: unknown,
  previous?: unknown,
): Promise<void> {
  if (workspace === "settlements") {
    await writeSettlementsState(
      client,
      state as SettlementsStateData,
      previous as SettlementsStateData | undefined,
    );
  } else if (workspace === "risk") {
    await writeRiskState(
      client,
      state as RiskStateData,
      previous as RiskStateData | undefined,
    );
  } else {
    await writeReconciliationState(
      client,
      state as ReconciliationStateData,
      previous as ReconciliationStateData | undefined,
    );
  }
}

async function readDomainState(
  client: PoolClient,
  workspace: DomainWorkspace,
  seed: unknown,
): Promise<unknown> {
  if (workspace === "settlements") {
    return readSettlementsState(client);
  }
  if (workspace === "risk") {
    return readRiskState(client);
  }
  return readReconciliationState(client, seed as ReconciliationStateData);
}

interface MigrationInfo {
  mode: "domain" | "legacy";
  updatedAt: Date;
}

async function ensureMigrated(
  client: PoolClient,
  workspace: DomainWorkspace,
  seed: unknown,
): Promise<MigrationInfo> {
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
    `workspace-domain:${workspace}`,
  ]);
  const modeResult = await client.query(
    "SELECT mode, updated_at FROM workspace_storage_modes WHERE workspace=$1",
    [workspace],
  );
  const modeRow = modeResult.rows[0];
  if (modeRow) {
    const mode: "domain" | "legacy" = modeRow.mode === "legacy" ? "legacy" : "domain";
    if (mode === "domain" && workspace === "settlements") {
      const seeded = seed as SettlementsStateData;
      const countResult = await client.query(
        `SELECT (SELECT count(*)::int FROM settlement_payments) AS payments,
                (SELECT count(*)::int FROM settlement_corridor_sweeps) AS sweeps`,
      );
      const counts = countResult.rows[0] ?? {};
      if (Number(counts.payments ?? 0) === 0) {
        await bulkInsert(
          client,
          "settlement_payments",
          ["id", "sort_order", "rail", "beneficiary", "corridor", "amount", "currency", "value_date", "status"],
          seeded.payments.map((item, index) => [item.id, index, item.rail, item.beneficiary, item.corridor, item.amount, item.currency, item.valueDate, item.status]),
        );
      }
      if (Number(counts.sweeps ?? 0) === 0) {
        await bulkInsert(
          client,
          "settlement_corridor_sweeps",
          ["id", "sort_order", "corridor", "source_account", "target_account", "amount", "currency", "status"],
          seeded.sweeps.map((item, index) => [item.id, index, item.corridor, item.sourceAccount, item.targetAccount, item.amount, item.currency, item.status]),
        );
      }
    }
    return {
      mode,
      updatedAt: modeRow.updated_at ? new Date(modeRow.updated_at) : new Date(),
    };
  }

  const legacyResult = await client.query(
    "SELECT state, updated_at FROM workspace_states WHERE workspace=$1",
    [workspace],
  );
  const legacyRow = legacyResult.rows[0];
  let state: unknown = seed;
  let updatedAt = new Date();

  if (legacyRow) {
    updatedAt = legacyRow.updated_at ? new Date(legacyRow.updated_at) : new Date();
    await client.query(
      `INSERT INTO workspace_states_backups (id, workspace, state, legacy_updated_at)
       SELECT $1, $2, $3::jsonb, $4
       WHERE NOT EXISTS (SELECT 1 FROM workspace_states_backups WHERE workspace=$2)`,
      [
        `${workspace}-pre-domain-migration`,
        workspace,
        JSON.stringify(legacyRow.state),
        updatedAt,
      ],
    );
    state = normalizeState(workspace, legacyRow.state, seed);
  }

  await writeDomainState(client, workspace, state);
  await client.query(
    `INSERT INTO workspace_states (workspace, state, updated_at)
     VALUES ($1, $2::jsonb, $3)
     ON CONFLICT (workspace) DO UPDATE SET state=EXCLUDED.state, updated_at=EXCLUDED.updated_at`,
    [workspace, JSON.stringify(state), updatedAt],
  );
  await client.query(
    `INSERT INTO workspace_storage_modes (workspace, mode, updated_at)
     VALUES ($1, 'domain', $2)`,
    [workspace, updatedAt],
  );
  return { mode: "domain", updatedAt };
}

export async function readDomainWorkspace<T>(
  workspace: DomainWorkspace,
  seed: T,
): Promise<DomainWorkspaceSnapshot<T>> {
  await ensureDomainTables();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const info = await ensureMigrated(client, workspace, seed);
    let state: unknown;
    let updatedAt = info.updatedAt;

    if (info.mode === "legacy") {
      const legacy = await client.query(
        "SELECT state, updated_at FROM workspace_states WHERE workspace=$1",
        [workspace],
      );
      const row = legacy.rows[0];
      state = normalizeState(workspace, row?.state ?? seed, seed);
      if (row?.updated_at) updatedAt = new Date(row.updated_at);
    } else {
      state = await readDomainState(client, workspace, seed);
    }

    await client.query("COMMIT");
    return { state: state as T, updatedAt: updatedAt.toISOString() };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function mutateDomainWorkspace<T>(
  workspace: DomainWorkspace,
  seed: T,
  updater: (state: T) => T,
): Promise<DomainWorkspaceSnapshot<T>> {
  await ensureDomainTables();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const info = await ensureMigrated(client, workspace, seed);

    if (info.mode === "legacy") {
      const legacy = await client.query(
        "SELECT state FROM workspace_states WHERE workspace=$1 FOR UPDATE",
        [workspace],
      );
      const current = normalizeState(workspace, legacy.rows[0]?.state ?? seed, seed) as T;
      const next = updater(clone(current));
      const updatedAt = new Date();
      await client.query(
        "UPDATE workspace_states SET state=$2::jsonb, updated_at=$3 WHERE workspace=$1",
        [workspace, JSON.stringify(next), updatedAt],
      );
      await client.query("COMMIT");
      return { state: next, updatedAt: updatedAt.toISOString() };
    }

    const current = (await readDomainState(client, workspace, seed)) as T;
    const next = updater(clone(current));
    if (!sameSlice(current, next)) {
      await writeDomainState(client, workspace, next, current);
    }
    const updatedAt = new Date();
    await client.query(
      "UPDATE workspace_storage_modes SET updated_at=$2 WHERE workspace=$1",
      [workspace, updatedAt],
    );
    await client.query(
      `INSERT INTO workspace_states (workspace, state, updated_at)
       VALUES ($1, $2::jsonb, $3)
       ON CONFLICT (workspace) DO UPDATE SET state=EXCLUDED.state, updated_at=EXCLUDED.updated_at`,
      [workspace, JSON.stringify(next), updatedAt],
    );
    await client.query("COMMIT");
    return { state: next, updatedAt: updatedAt.toISOString() };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** Switch a workspace between domain tables and legacy JSON for rollback. */
export async function setWorkspaceStorageMode(
  workspace: DomainWorkspace,
  mode: "domain" | "legacy",
): Promise<void> {
  await ensureDomainTables();
  await getPool().query(
    `INSERT INTO workspace_storage_modes (workspace, mode, updated_at)
     VALUES ($1, $2, now())
     ON CONFLICT (workspace) DO UPDATE SET mode=EXCLUDED.mode, updated_at=now()`,
    [workspace, mode],
  );
}
