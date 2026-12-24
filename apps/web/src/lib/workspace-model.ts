import {
  BRIEFING_CLAIMS,
  DISPOSITION_ITEMS,
  PATTERN_TAGS,
  QUEUE_ITEMS,
  REMEDIATION_ACTIONS,
  UPSTREAM_FAILURES,
  type BriefingClaim,
  type DispositionItem,
  type PatternTag,
  type QueueItem,
  type RemediationAction,
  type UpstreamFailure,
} from "@/features/settlements/operations-data";
import {
  AUDIT_REVIEW_EVENTS,
  BCBS_SNAPSHOTS,
  ESCALATION_CASES,
  FEATURE_DRIFT,
  MANUAL_OVERRIDES,
  MODEL_EVALUATIONS,
  POLICY_RULES,
  REPORT_PACKS,
  SCENARIOS,
  SHORTFALL_HISTORY,
  SOD_CHECKS,
  type AuditReviewEvent,
  type EscalationCase,
  type ModelEvaluation,
  type PolicyRule,
} from "@/features/risk/governance-data";
import {
  BCBS248_BREACHES,
  BCBS248_RESUBMISSIONS,
  INITIAL_FUNDING,
  INITIAL_FUNDING_AUDIT,
  LIQUIDITY_ANOMALIES,
  type BcbsBreach,
  type BcbsResubmission,
  type FundingAuditEntry,
  type FundingOption,
  type LiquidityAnomaly,
} from "@/features/treasury/data";
import { INITIAL_RELEASES, type ReleaseItem } from "@/features/settlements/data";
import {
  BREAK_QUEUE,
  INITIAL_DECISIONS,
  MODEL_METRICS,
  RETRAINING_CANDIDATES,
  type AnalystDecision,
  type BreakQueueItem,
  type RetrainingCandidate,
} from "@/features/reconciliation/data";
import { SAMPLE_EXCEPTIONS } from "@/lib/treasury-data";
import { WORKFLOW_NOTIFICATIONS } from "@/features/workflows/data";
import type { TreasuryException } from "@/types/treasury";

export type WorkspaceKey =
  | "settlements"
  | "risk"
  | "liquidity"
  | "reconciliation"
  | "shared";

export type BcbsSnapshot = (typeof BCBS_SNAPSHOTS)[number];
export type ReportPack = (typeof REPORT_PACKS)[number];
export type FeatureDriftRow = (typeof FEATURE_DRIFT)[number];
export type ManualOverride = (typeof MANUAL_OVERRIDES)[number];
export type Scenario = (typeof SCENARIOS)[number];
export type SodCheck = (typeof SOD_CHECKS)[number];
export type ShortfallRow = (typeof SHORTFALL_HISTORY)[number];

export interface EvidenceResolution {
  id: string;
  claimId: string;
  status: BriefingClaim["status"];
  reasonCode: string;
  recordedAt: string;
}

export interface SettlementsState {
  queue: QueueItem[];
  releases: ReleaseItem[];
  flaggedQueueIds: string[];
  failures: UpstreamFailure[];
  dispositions: DispositionItem[];
  remediations: RemediationAction[];
  evidenceClaims: BriefingClaim[];
  evidenceLog: EvidenceResolution[];
  patternTags: PatternTag[];
}

export interface RiskState {
  policies: PolicyRule[];
  models: ModelEvaluation[];
  snapshots: BcbsSnapshot[];
  reportPacks: ReportPack[];
  exportedPackIds: string[];
  auditEvents: AuditReviewEvent[];
  verifiedEventIds: string[];
  scenarios: Scenario[];
  validatedScenarioIds: string[];
  escalations: EscalationCase[];
}

export interface LiquidityState {
  funding: FundingOption[];
  fundingAudit: FundingAuditEntry[];
  bcbsBreaches: BcbsBreach[];
  bcbsResubmissions: BcbsResubmission[];
  anomalies: LiquidityAnomaly[];
}

export type ResolutionAction =
  | "match"
  | "partial"
  | "split"
  | "adjustment"
  | "write-off";

export interface ResolutionEntry {
  id: string;
  breakId: string;
  action: ResolutionAction;
  detail: string;
  note: string;
  timeUtc: string;
}

export interface ReconciliationState {
  breakQueue: BreakQueueItem[];
  resolutions: ResolutionEntry[];
  resolvedBreaks: string[];
  decisions: AnalystDecision[];
  retrainingCandidates: RetrainingCandidate[];
  feedbackCaptured: number;
  sentDraftIds: string[];
  draftEdits: Record<string, string>;
}

export type ExceptionAction = "accepted" | "modified" | "rejected";

export interface ExceptionActionRecord {
  id: string;
  exceptionId: string;
  action: ExceptionAction;
  note: string;
  actor: string;
  timeUtc: string;
}

export interface SharedState {
  exceptions: TreasuryException[];
  exceptionAudit: ExceptionActionRecord[];
  notificationsReadIds: string[];
}

export interface WorkspaceEnvelope<T> {
  state: T;
  updatedAt: string;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function buildSettlementsSeed(): SettlementsState {
  return {
    queue: clone(QUEUE_ITEMS),
    releases: clone(INITIAL_RELEASES),
    flaggedQueueIds: QUEUE_ITEMS.filter((item) => item.slaMinutes <= 30).map((item) => item.id),
    failures: clone(UPSTREAM_FAILURES),
    dispositions: clone(DISPOSITION_ITEMS),
    remediations: clone(REMEDIATION_ACTIONS),
    evidenceClaims: clone(BRIEFING_CLAIMS),
    evidenceLog: [],
    patternTags: clone(PATTERN_TAGS),
  };
}

export function buildRiskSeed(): RiskState {
  return {
    policies: clone(POLICY_RULES),
    models: clone(MODEL_EVALUATIONS),
    snapshots: clone(BCBS_SNAPSHOTS),
    reportPacks: clone(REPORT_PACKS),
    exportedPackIds: [],
    auditEvents: clone(AUDIT_REVIEW_EVENTS),
    verifiedEventIds: [],
    scenarios: clone(SCENARIOS),
    validatedScenarioIds: [],
    escalations: clone(ESCALATION_CASES),
  };
}

export function buildLiquiditySeed(): LiquidityState {
  return {
    funding: clone(INITIAL_FUNDING),
    fundingAudit: clone(INITIAL_FUNDING_AUDIT),
    bcbsBreaches: clone(BCBS248_BREACHES),
    bcbsResubmissions: clone(BCBS248_RESUBMISSIONS),
    anomalies: clone(LIQUIDITY_ANOMALIES),
  };
}

export function buildReconciliationSeed(): ReconciliationState {
  return {
    breakQueue: clone(BREAK_QUEUE),
    resolutions: [],
    resolvedBreaks: [],
    decisions: clone(INITIAL_DECISIONS),
    retrainingCandidates: clone(RETRAINING_CANDIDATES),
    feedbackCaptured: MODEL_METRICS.feedbackCaptured,
    sentDraftIds: [],
    draftEdits: {},
  };
}

export function buildSharedSeed(): SharedState {
  return {
    exceptions: clone(SAMPLE_EXCEPTIONS),
    exceptionAudit: [],
    notificationsReadIds: [],
  };
}

export function isWorkspaceKey(value: string): value is WorkspaceKey {
  return (
    value === "settlements" ||
    value === "risk" ||
    value === "liquidity" ||
    value === "reconciliation" ||
    value === "shared"
  );
}

export function allNotificationIds(): string[] {
  return WORKFLOW_NOTIFICATIONS.map((item) => item.id);
}
