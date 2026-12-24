import { Pool, type PoolClient } from "pg";

export type DomainWorkspace = "settlements" | "reconciliation";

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
];

async function ensureDomainTables(): Promise<void> {
  if (!storeGlobal.__cashLiquidityDomainTables) {
    storeGlobal.__cashLiquidityDomainTables = (async () => {
      const pool = getPool();
      for (const statement of DDL) {
        await pool.query(statement);
      }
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
): SettlementsStateData | ReconciliationStateData {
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
): Promise<void> {
  await client.query("DELETE FROM settlement_evidence_claims");
  await client.query("DELETE FROM settlement_queue_items");
  await client.query("DELETE FROM settlement_releases");
  await client.query("DELETE FROM settlement_upstream_failures");
  await client.query("DELETE FROM settlement_dispositions");
  await client.query("DELETE FROM settlement_remediations");
  await client.query("DELETE FROM settlement_evidence_resolutions");
  await client.query("DELETE FROM settlement_pattern_tags");

  const flagged = new Set(state.flaggedQueueIds);
  for (const [index, item] of state.queue.entries()) {
    await client.query(
      `INSERT INTO settlement_queue_items
        (id, sort_order, rail_type, rail, counterparty, amount, currency, instruction_type, cutoff_utc, sla_minutes, status, flagged)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        item.id,
        index,
        item.railType,
        item.rail,
        item.counterparty,
        item.amount,
        item.currency,
        item.instructionType,
        item.cutoffUtc,
        item.slaMinutes,
        item.status,
        flagged.has(item.id),
      ],
    );
  }

  for (const [index, item] of state.releases.entries()) {
    await client.query(
      `INSERT INTO settlement_releases
        (id, sort_order, rail, counterparty, amount, currency, cutoff_utc, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        item.id,
        index,
        item.rail,
        item.counterparty,
        item.amount,
        item.currency,
        item.cutoffUtc,
        item.status,
      ],
    );
  }

  for (const [index, item] of state.failures.entries()) {
    await client.query(
      `INSERT INTO settlement_upstream_failures
        (id, sort_order, category, source, reference, account, account_type, amount, currency,
         reported_utc, delay_minutes, downstream_break, detail, next_step, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        item.id,
        index,
        item.category,
        item.source,
        item.reference,
        item.account,
        item.accountType,
        item.amount,
        item.currency,
        item.reportedUtc,
        item.delayMinutes,
        item.downstreamBreak,
        item.detail,
        item.nextStep,
        item.status,
      ],
    );
  }

  for (const [index, item] of state.dispositions.entries()) {
    await client.query(
      `INSERT INTO settlement_dispositions
        (id, sort_order, anomaly_type, reference, counterparty, amount, currency,
         model_score, model_reason, suggested_disposition, suggested_team, status, assigned_team)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        item.id,
        index,
        item.anomalyType,
        item.reference,
        item.counterparty,
        item.amount,
        item.currency,
        item.modelScore,
        item.modelReason,
        item.suggestedDisposition,
        item.suggestedTeam,
        item.status,
        item.assignedTeam,
      ],
    );
  }

  for (const [index, item] of state.remediations.entries()) {
    await client.query(
      `INSERT INTO settlement_remediations
        (id, sort_order, action_type, reference, counterparty, amount, currency, description,
         required_role, status, first_signer, first_signer_id, second_signer, second_signer_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        item.id,
        index,
        item.actionType,
        item.reference,
        item.counterparty,
        item.amount,
        item.currency,
        item.description,
        item.requiredRole,
        item.status,
        item.firstSigner,
        item.firstSignerId ?? null,
        item.secondSigner,
        item.secondSignerId ?? null,
      ],
    );
  }

  for (const [index, claim] of state.evidenceClaims.entries()) {
    await client.query(
      `INSERT INTO settlement_evidence_claims
        (id, sort_order, briefing_id, briefing_title, case_reference, claim, conclusion, status, reason_code)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        claim.id,
        index,
        claim.briefingId,
        claim.briefingTitle,
        claim.caseReference,
        claim.claim,
        claim.conclusion,
        claim.status,
        claim.reasonCode,
      ],
    );
    for (const [refIndex, ref] of claim.references.entries()) {
      await client.query(
        `INSERT INTO settlement_evidence_references
          (claim_id, id, sort_order, standard, source, excerpt, matches_claim)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [claim.id, ref.id, refIndex, ref.standard, ref.source, ref.excerpt, ref.matchesClaim],
      );
    }
  }

  for (const [index, item] of state.evidenceLog.entries()) {
    await client.query(
      `INSERT INTO settlement_evidence_resolutions
        (id, sort_order, claim_id, status, reason_code, recorded_at)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [item.id, index, item.claimId, item.status, item.reasonCode, item.recordedAt],
    );
  }

  for (const [index, item] of state.patternTags.entries()) {
    await client.query(
      `INSERT INTO settlement_pattern_tags
        (id, sort_order, counterparty, rail, pattern_type, observation, average_lag_minutes,
         occurrences, proposed_change, current_value, proposed_value, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        item.id,
        index,
        item.counterparty,
        item.rail,
        item.patternType,
        item.observation,
        item.averageLagMinutes,
        item.occurrences,
        item.proposedChange,
        item.currentValue,
        item.proposedValue,
        item.status,
      ],
    );
  }
}

async function readSettlementsState(client: PoolClient): Promise<SettlementsStateData> {
  const queueRows = (
    await client.query("SELECT * FROM settlement_queue_items ORDER BY sort_order, id")
  ).rows;
  const releaseRows = (
    await client.query("SELECT * FROM settlement_releases ORDER BY sort_order, id")
  ).rows;
  const failureRows = (
    await client.query("SELECT * FROM settlement_upstream_failures ORDER BY sort_order, id")
  ).rows;
  const dispositionRows = (
    await client.query("SELECT * FROM settlement_dispositions ORDER BY sort_order, id")
  ).rows;
  const remediationRows = (
    await client.query("SELECT * FROM settlement_remediations ORDER BY sort_order, id")
  ).rows;
  const claimRows = (
    await client.query("SELECT * FROM settlement_evidence_claims ORDER BY sort_order, id")
  ).rows;
  const referenceRows = (
    await client.query(
      "SELECT * FROM settlement_evidence_references ORDER BY claim_id, sort_order, id",
    )
  ).rows;
  const evidenceLogRows = (
    await client.query("SELECT * FROM settlement_evidence_resolutions ORDER BY sort_order, id")
  ).rows;
  const patternRows = (
    await client.query("SELECT * FROM settlement_pattern_tags ORDER BY sort_order, id")
  ).rows;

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
): Promise<void> {
  await client.query("DELETE FROM reconciliation_breaks WHERE break_id LIKE 'BRK-%'");
  await client.query("DELETE FROM reconciliation_matches WHERE match_id LIKE 'RES-%'");
  await client.query("DELETE FROM operator_feedback WHERE feedback_id LIKE 'DEC-%'");
  await client.query("DELETE FROM reconciliation_retraining_candidates");
  await client.query("DELETE FROM reconciliation_copilot_drafts");
  await client.query("DELETE FROM reconciliation_state_meta");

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

  for (const [index, item] of state.retrainingCandidates.entries()) {
    await client.query(
      `INSERT INTO reconciliation_retraining_candidates
        (id, sort_order, model, change, samples, expected_impact, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [item.id, index, item.model, item.change, item.samples, item.expectedImpact, item.status],
    );
  }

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

async function writeDomainState(
  client: PoolClient,
  workspace: DomainWorkspace,
  state: unknown,
): Promise<void> {
  if (workspace === "settlements") {
    await writeSettlementsState(client, state as SettlementsStateData);
  } else {
    await writeReconciliationState(client, state as ReconciliationStateData);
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
    return {
      mode: modeRow.mode === "legacy" ? "legacy" : "domain",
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
    await writeDomainState(client, workspace, next);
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
