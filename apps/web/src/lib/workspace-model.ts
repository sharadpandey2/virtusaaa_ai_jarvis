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

export type WorkspaceKey = "settlements" | "risk";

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

export function isWorkspaceKey(value: string): value is WorkspaceKey {
  return value === "settlements" || value === "risk";
}
